-- The daily journey: a real Bible (highlights, saved verses, private notes),
-- class work with drafts and clear statuses, class announcements, kinder
-- streaks, and family updates that parents can switch off.

-- ---------------------------------------------------------------------------
-- Bible: what a child marks and writes is theirs alone, like the journal
-- ---------------------------------------------------------------------------

create table public.bible_marks (
  organization_id uuid not null,
  kid_id uuid not null,
  book smallint not null check (book between 1 and 66),
  chapter smallint not null check (chapter between 1 and 150),
  -- 0 is the whole chapter (a bookmark)
  verse smallint not null check (verse between 0 and 176),
  color text check (color in ('gold', 'mint', 'sky', 'pink')),
  saved boolean not null default false,
  note text check (char_length(note) between 1 and 1000),
  updated_at timestamptz not null default now(),
  primary key (kid_id, book, chapter, verse),
  check (color is not null or saved or note is not null),
  foreign key (organization_id, kid_id) references public.kids (organization_id, id) on delete cascade
);

-- where the child stopped reading
create table public.bible_places (
  kid_id uuid primary key,
  organization_id uuid not null,
  book smallint not null check (book between 1 and 66),
  chapter smallint not null check (chapter between 1 and 150),
  updated_at timestamptz not null default now(),
  foreign key (organization_id, kid_id) references public.kids (organization_id, id) on delete cascade
);

alter table public.bible_marks enable row level security;
alter table public.bible_places enable row level security;
revoke all on public.bible_marks, public.bible_places from anon, authenticated;
grant select, insert, update, delete on public.bible_marks to authenticated;
grant select, insert, update on public.bible_places to authenticated;
create policy bible_marks_own on public.bible_marks for all to authenticated
  using (kid_id = app.my_kid_id()) with check (kid_id = app.my_kid_id() and organization_id = app.my_kid_org());
create policy bible_places_own on public.bible_places for all to authenticated
  using (kid_id = app.my_kid_id()) with check (kid_id = app.my_kid_id() and organization_id = app.my_kid_org());

-- ---------------------------------------------------------------------------
-- family updates: parents choose what they hear about
-- ---------------------------------------------------------------------------

create table public.family_updates (
  user_id uuid primary key references auth.users (id) on delete cascade,
  reading boolean not null default true,
  work boolean not null default true,
  news boolean not null default true,
  updated_at timestamptz not null default now()
);
alter table public.family_updates enable row level security;
revoke all on public.family_updates from anon, authenticated;
grant select, insert, update on public.family_updates to authenticated;
create policy family_updates_own on public.family_updates for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- p_topic: reading, work or news. Check-in, pickup and safeguarding never go through here.
create function app.notify_family(p_kid uuid, p_topic text, p_title text, p_body text, p_link text) returns void
language sql security definer set search_path = ''
as $$
  insert into public.notifications (organization_id, recipient_id, kind, title, body, link)
  select k.organization_id, g.user_id, 'family_' || p_topic, p_title, p_body, p_link
  from public.guardians g
  join public.kids k on k.id = g.kid_id and k.status = 'active'
  left join public.family_updates f on f.user_id = g.user_id
  where g.kid_id = p_kid
    and case p_topic when 'reading' then coalesce(f.reading, true) when 'work' then coalesce(f.work, true) else coalesce(f.news, true) end
$$;

-- ---------------------------------------------------------------------------
-- reading: tell the family, at most once a day for each child
-- ---------------------------------------------------------------------------

create function app.on_reading_done() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare v_name text; v_ref text; v_link text := '/p/kids/' || new.kid_id;
begin
  if exists (select 1 from public.reading_progress r join public.organizations o on o.id = r.organization_id
             where r.kid_id = new.kid_id and r.day_id <> new.day_id
               and (r.read_at at time zone o.timezone)::date = app.org_today(o.id)) then
    return new;
  end if;
  select first_name into v_name from public.kids where id = new.kid_id;
  select reference into v_ref from public.reading_plan_days where id = new.day_id;
  perform app.notify_family(new.kid_id, 'reading', v_name || ' finished a Bible reading', v_ref, v_link);
  return new;
end;
$$;
create trigger reading_done_family after insert on public.reading_progress for each row execute function app.on_reading_done();

-- parents can see what a plan asks, for the plans their own children are given
create policy reading_plans_read_family on public.reading_plans for select to authenticated using (
  exists (select 1 from public.guardians g join public.kids k on k.id = g.kid_id
          where g.user_id = (select auth.uid()) and k.status = 'active'
            and (reading_plans.organization_id is null or reading_plans.organization_id = k.organization_id))
);

-- ---------------------------------------------------------------------------
-- streaks: one rest day never breaks a Fire Streak
-- ---------------------------------------------------------------------------

create or replace function app.record_activity(p_kid uuid, p_day date) returns void
language plpgsql security definer set search_path = ''
as $$
declare v_org uuid; s public.kid_stats%rowtype; v_new integer; v_streak integer;
begin
  select organization_id into v_org from public.kids where id = p_kid and status = 'active';
  if v_org is null then raise exception 'kid_not_found'; end if;
  perform app.ensure_stats(p_kid);
  insert into public.activity_days (organization_id, kid_id, day) values (v_org, p_kid, p_day)
  on conflict do nothing;
  get diagnostics v_new = row_count;
  if v_new = 0 then return; end if;
  select * into s from public.kid_stats where kid_id = p_kid for update;
  if s.last_active_day is null or p_day > s.last_active_day then
    v_streak := case when s.last_active_day >= p_day - 2 then s.streak_current + 1 else 1 end;
    update public.kid_stats set
      streak_current = v_streak,
      streak_best = greatest(s.streak_best, v_streak),
      last_active_day = p_day,
      visits = visits + 1,
      updated_at = now()
    where kid_id = p_kid;
  else
    update public.kid_stats set visits = visits + 1, updated_at = now() where kid_id = p_kid;
  end if;
  perform app.award_points(p_kid, 'daily_visit', p_day::text);
end;
$$;

-- ---------------------------------------------------------------------------
-- class work: new, in progress (a draft), submitted, reviewed, completed
-- ---------------------------------------------------------------------------

create table public.work_drafts (
  organization_id uuid not null,
  assignment_id uuid not null,
  kid_id uuid not null,
  body text not null check (char_length(body) between 1 and 4000),
  updated_at timestamptz not null default now(),
  primary key (assignment_id, kid_id),
  foreign key (organization_id, assignment_id) references public.assignments (organization_id, id) on delete cascade,
  foreign key (organization_id, kid_id) references public.kids (organization_id, id) on delete cascade
);
alter table public.work_drafts enable row level security;
revoke all on public.work_drafts from anon, authenticated;
grant select, insert, update, delete on public.work_drafts to authenticated;
-- a draft is the child's own until they hand it in
create policy work_drafts_own on public.work_drafts for all to authenticated
  using (kid_id = app.my_kid_id())
  with check (kid_id = app.my_kid_id() and organization_id = app.my_kid_org()
              and exists (select 1 from public.assignments a where a.id = assignment_id and a.status = 'published'));

alter table public.submissions add column completed_at timestamptz;

-- The child has read what their teacher wrote.
create function public.finish_work(p_assignment uuid) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  update public.submissions set completed_at = coalesce(completed_at, now())
  where assignment_id = p_assignment and kid_id = app.my_kid_id() and graded_at is not null;
  if not found then raise exception 'not_allowed'; end if;
end;
$$;
revoke execute on function public.finish_work(uuid) from public, anon;
grant execute on function public.finish_work(uuid) to authenticated, service_role;

create function app.on_submission() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare v_name text; v_title text;
begin
  select first_name into v_name from public.kids where id = new.kid_id;
  select title into v_title from public.assignments where id = new.assignment_id;
  if tg_op = 'INSERT' then
    delete from public.work_drafts where assignment_id = new.assignment_id and kid_id = new.kid_id;
    perform app.notify_family(new.kid_id, 'work', v_name || ' handed in class work', v_title, '/p/kids/' || new.kid_id);
  elsif new.graded_at is not null and old.graded_at is null then
    perform app.notify_family(new.kid_id, 'work', v_name || '''s work has been marked', v_title, '/p/kids/' || new.kid_id);
  end if;
  return new;
end;
$$;
create trigger submission_family after insert or update of graded_at on public.submissions for each row execute function app.on_submission();

create or replace function app.on_assignment_published() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare k record;
begin
  if new.status = 'published' and (tg_op = 'INSERT' or old.status is distinct from 'published') then
    for k in select x.id, x.user_id, x.first_name from public.kids x where x.organization_id = new.organization_id and x.status = 'active'
               and (new.class_id is null or x.class_id = new.class_id) loop
      perform app.notify(new.organization_id, k.user_id, 'assignment', 'New class work', new.title, '/k/' || app.org_slug(new.organization_id) || '/class');
      perform app.notify_family(k.id, 'work', k.first_name || ' has new class work', new.title, '/p/kids/' || k.id);
    end loop;
  end if;
  return new;
end;
$$;

-- parents can see what their child has been asked to do
drop policy assignments_read on public.assignments;
create policy assignments_read on public.assignments for select to authenticated using (
  app.has_org_role(organization_id, array['org_admin', 'teacher']::public.org_role[])
  or (status in ('published', 'closed') and (app.kid_sees(organization_id, class_id) or app.guardian_sees(organization_id, class_id)))
);

-- ---------------------------------------------------------------------------
-- class announcements: one way, teacher to class
-- ---------------------------------------------------------------------------

create table public.announcements (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  class_id uuid,
  title text not null check (char_length(btrim(title)) between 1 and 100),
  body text not null check (char_length(btrim(body)) between 1 and 1000),
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  foreign key (organization_id, class_id) references public.classes (organization_id, id) on delete cascade
);
create index announcements_org on public.announcements (organization_id, created_at desc);
alter table public.announcements enable row level security;
revoke all on public.announcements from anon, authenticated;
grant select, delete on public.announcements to authenticated;
grant insert (organization_id, class_id, title, body, created_by) on public.announcements to authenticated;
create policy announcements_read on public.announcements for select to authenticated using (
  app.has_org_role(organization_id, array['org_admin', 'teacher']::public.org_role[])
  or app.kid_sees(organization_id, class_id) or app.guardian_sees(organization_id, class_id)
);
create policy announcements_insert on public.announcements for insert to authenticated with check (
  app.has_org_role(organization_id, array['org_admin', 'teacher']::public.org_role[]) and app.org_is_writable(organization_id)
  and created_by = (select auth.uid())
);
create policy announcements_delete on public.announcements for delete to authenticated using (
  app.has_org_role(organization_id, array['org_admin', 'teacher']::public.org_role[])
);

create function app.on_announcement() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare k record;
begin
  for k in select x.id, x.user_id from public.kids x where x.organization_id = new.organization_id and x.status = 'active'
             and (new.class_id is null or x.class_id = new.class_id) loop
    perform app.notify(new.organization_id, k.user_id, 'announcement', new.title, left(new.body, 140), '/k/' || app.org_slug(new.organization_id) || '/class');
  end loop;
  -- a parent with two children in the class hears it once
  insert into public.notifications (organization_id, recipient_id, kind, title, body, link)
  select distinct new.organization_id, g.user_id, 'family_news', new.title, left(new.body, 140), '/p'
  from public.guardians g
  join public.kids x on x.id = g.kid_id and x.organization_id = new.organization_id and x.status = 'active'
  left join public.family_updates f on f.user_id = g.user_id
  where (new.class_id is null or x.class_id = new.class_id) and coalesce(f.news, true);
  return new;
end;
$$;
create trigger announcement_sent after insert on public.announcements for each row execute function app.on_announcement();

-- ---------------------------------------------------------------------------
-- more reading plans for every club with Bible content on
-- ---------------------------------------------------------------------------

do $$
declare p uuid;
begin
  insert into public.reading_plans (title, summary) values ('The Christmas story', 'Six days, from the angel to the wise men.') returning id into p;
  insert into public.reading_plan_days (plan_id, day, reference, summary) values
  (p, 1, 'Luke 1:26-38', 'An angel brings Mary some surprising news.'),
  (p, 2, 'Matthew 1:18-25', 'Joseph has a dream and trusts God.'),
  (p, 3, 'Luke 2:1-7', 'A long journey, and a baby in a manger.'),
  (p, 4, 'Luke 2:8-20', 'Shepherds hear the news first.'),
  (p, 5, 'Luke 2:25-38', 'Simeon and Anna have waited a long time for this.'),
  (p, 6, 'Matthew 2:1-12', 'Wise men follow a star.');
  insert into public.reading_plans (title, summary) values ('The Easter story', 'Seven days, from the donkey to the empty tomb.') returning id into p;
  insert into public.reading_plan_days (plan_id, day, reference, summary) values
  (p, 1, 'Luke 19:28-40', 'Jesus rides into Jerusalem on a young donkey.'),
  (p, 2, 'John 13:1-15', 'Jesus washes his friends'' feet.'),
  (p, 3, 'Luke 22:14-20', 'The last supper.'),
  (p, 4, 'Luke 22:39-46', 'Jesus prays in the dark.'),
  (p, 5, 'Luke 23:33-47', 'Jesus dies on the cross. This is a sad reading: share it with a grown-up.'),
  (p, 6, 'John 20:1-18', 'Mary finds the tomb empty, and hears her name.'),
  (p, 7, 'Luke 24:13-35', 'Two friends meet Jesus on the road.');
  insert into public.reading_plans (title, summary) values ('Stories Jesus told', 'Six short stories with big ideas.') returning id into p;
  insert into public.reading_plan_days (plan_id, day, reference, summary) values
  (p, 1, 'Matthew 7:24-27', 'Two builders, and one big storm.'),
  (p, 2, 'Mark 4:3-9', 'A farmer scatters seed.'),
  (p, 3, 'Matthew 13:31-33', 'A tiny seed grows into a tree.'),
  (p, 4, 'Luke 15:8-10', 'A woman looks everywhere for one lost coin.'),
  (p, 5, 'Luke 15:11-32', 'A son comes home, and his father runs to him.'),
  (p, 6, 'Matthew 18:21-35', 'A story about forgiving.');
  insert into public.reading_plans (title, summary) values ('Heroes of long ago', 'Eight people who trusted God.') returning id into p;
  insert into public.reading_plan_days (plan_id, day, reference, summary) values
  (p, 1, 'Genesis 6:13-22', 'Noah builds a boat on dry land.'),
  (p, 2, 'Exodus 2:1-10', 'A baby in a basket: Moses is saved.'),
  (p, 3, 'Joshua 1:1-9', 'Joshua is told to be strong and brave.'),
  (p, 4, 'Ruth 1:6-18', 'Ruth stays with Naomi.'),
  (p, 5, '1 Samuel 3:1-10', 'Samuel hears a voice in the night.'),
  (p, 6, '1 Samuel 17:32-50', 'David faces Goliath.'),
  (p, 7, 'Esther 4:10-17', 'Esther decides to be brave.'),
  (p, 8, 'Daniel 6:16-23', 'Daniel and the lions.');
end $$;

revoke execute on function app.notify_family(uuid, text, text, text, text), app.on_reading_done(), app.on_submission(), app.on_announcement() from public, anon, authenticated;
