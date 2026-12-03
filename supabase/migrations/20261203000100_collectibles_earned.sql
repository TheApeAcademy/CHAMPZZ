-- Champ collection, earned by doing.
--
-- Before: every collectible unlocked by itself once a kid's points passed a
-- threshold. Now each one is earned by a specific thing the kid did (a streak,
-- finishing a quest, check-ins, games, reading, assignments, a memory verse a
-- leader heard), or awarded by a leader for something only a person can see
-- (kindness). Kids own what they earn, with the date and how. Items come in
-- sets; finishing a set wins a trophy. No randomness, nothing to buy, no trading.
--
-- Everything that changes a kid's progress already goes through kid_stats
-- (app.award_points and app.record_activity), so a trigger there checks the
-- collection without changing any existing function.

-- ---------------------------------------------------------------------------
-- catalogue: how each item is earned
-- ---------------------------------------------------------------------------

alter table public.collectibles
  add column how_to text,
  add column set_code text check (set_code is null or set_code ~ '^[a-z_]{2,32}$'),
  add column faith boolean not null default false,
  add column awardable boolean not null default false,
  -- {"type": "visits"|"streak"|"level"|"quests"|"verses_heard", "min": n}
  -- {"type": "source", "sources": ["attendance", ...], "min": n}
  -- {"type": "award"}: only a leader can give it
  add column criteria jsonb;

update public.collectibles c set how_to = v.how_to, set_code = v.set_code, awardable = v.awardable, criteria = v.criteria::jsonb
from (values
  ('spark',    'Visit Champ Town for the first time.',            'first_steps', false, '{"type":"visits","min":1}'),
  ('sunny',    'Keep a 3 day Fire Streak.',                       'first_steps', false, '{"type":"streak","min":3}'),
  ('splash',   'Finish a whole quest.',                           'first_steps', false, '{"type":"quests","min":1}'),
  ('sprout',   'Check in at club 4 times.',                       'showing_up',  false, '{"type":"source","sources":["attendance"],"min":4}'),
  ('homebase', 'Check in at club 12 times.',                      'showing_up',  false, '{"type":"source","sources":["attendance"],"min":12}'),
  ('rocket',   'Keep a 14 day Fire Streak.',                      'showing_up',  false, '{"type":"streak","min":14}'),
  ('kicker',   'Play 10 rounds in the Arena or Training.',        'big_brain',   false, '{"type":"source","sources":["arena_play","training_round"],"min":10}'),
  ('dreamer',  'Read on 7 days of a reading plan.',               'big_brain',   false, '{"type":"source","sources":["reading_day"],"min":7}'),
  ('zoom',     'Finish 5 assignments.',                           'big_brain',   false, '{"type":"source","sources":["assignment_done"],"min":5}'),
  ('bloom',    'A leader spots you being kind.',                  'good_heart',  true,  '{"type":"award"}'),
  ('heart',    'A leader sees you show up for a friend.',         'good_heart',  true,  '{"type":"award"}'),
  ('champion', 'Reach Champ, the top level.',                     null,          false, '{"type":"level","min":"champ"}')
) as v(code, how_to, set_code, awardable, criteria)
where c.code = v.code;

insert into public.collectibles (code, name, blurb, rarity, min_points, icon, color, sort, how_to, set_code, faith, awardable, criteria) values
  ('echo', 'Echo', 'Carries the Word in their heart.', 'rare', 0, 10, '#2F5BFF', 13,
   'Record your memory verse and have a leader listen to it.', 'good_heart', true, false, '{"type":"verses_heard","min":1}');

alter table public.collectibles
  alter column how_to set not null,
  alter column criteria set not null,
  add constraint collectibles_award_rule check ((criteria ->> 'type' = 'award') = awardable);

-- ---------------------------------------------------------------------------
-- what each kid owns
-- ---------------------------------------------------------------------------

create table public.kid_collectibles (
  organization_id uuid not null,
  kid_id uuid not null,
  code text not null references public.collectibles (code) on delete cascade,
  -- earned: the kid did the thing; award: a leader gave it; legacy: kept from the old points rule
  how text not null check (how in ('earned', 'award', 'legacy')),
  awarded_by uuid references auth.users (id) on delete set null,
  note text check (note is null or char_length(note) <= 140),
  earned_at timestamptz not null default now(),
  primary key (kid_id, code),
  foreign key (organization_id, kid_id) references public.kids (organization_id, id) on delete cascade
);
create index kid_collectibles_org_at on public.kid_collectibles (organization_id, earned_at desc);

alter table public.kid_collectibles enable row level security;
revoke all on public.kid_collectibles from anon;
revoke insert, update, delete on public.kid_collectibles from authenticated;
create policy kid_collectibles_read on public.kid_collectibles for select to authenticated using (app.can_see_kid(organization_id, kid_id));

-- ---------------------------------------------------------------------------
-- set trophies (the badge engine ignores the "set" type; sets are checked here)
-- ---------------------------------------------------------------------------

insert into public.badges (code, name, description, icon, criteria, sort) values
  ('set_first_steps', 'First Steps Set', 'Collect Spark, Sunny and Splash.', 'gift', '{"type":"set","set":"first_steps"}', 30),
  ('set_showing_up', 'Showing Up Set', 'Collect Sprout, Homebase and Rocket.', 'flame', '{"type":"set","set":"showing_up"}', 31),
  ('set_big_brain', 'Big Brain Set', 'Collect Kicker, Dreamer and Zoom.', 'star', '{"type":"set","set":"big_brain"}', 32),
  ('set_good_heart', 'Good Heart Set', 'Collect every item in the Good Heart set.', 'crown', '{"type":"set","set":"good_heart"}', 33);

-- After a kid gets an item: if that finishes its set (counting only items this
-- club can earn, so faith items never block a non-faith club), win the trophy.
create function app.collectible_set_check() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare v_set text; v_faith boolean; v_badge uuid;
begin
  select set_code into v_set from public.collectibles where code = new.code;
  if v_set is null then return null; end if;
  select faith_mode into v_faith from public.organizations where id = new.organization_id;
  if exists (select 1 from public.collectibles c
             where c.set_code = v_set and (not c.faith or v_faith)
               and not exists (select 1 from public.kid_collectibles kc where kc.kid_id = new.kid_id and kc.code = c.code)) then
    return null;
  end if;
  select id into v_badge from public.badges where organization_id is null and code = 'set_' || v_set and active;
  if v_badge is not null then
    insert into public.kid_badges (organization_id, kid_id, badge_id) values (new.organization_id, new.kid_id, v_badge) on conflict do nothing;
  end if;
  return null;
end;
$$;
create trigger kid_collectibles_set after insert on public.kid_collectibles for each row execute function app.collectible_set_check();

-- ---------------------------------------------------------------------------
-- engine
-- ---------------------------------------------------------------------------

-- Gives a kid every item they have now earned and do not own yet. Returns how many.
create function app.evaluate_collectibles(p_kid uuid) returns integer
language plpgsql security definer set search_path = ''
as $$
declare
  v_org uuid; v_faith boolean;
  s public.kid_stats%rowtype;
  c record; v_ok boolean; v_n integer := 0; v_min integer;
begin
  select k.organization_id, o.faith_mode into v_org, v_faith
  from public.kids k join public.organizations o on o.id = k.organization_id
  where k.id = p_kid and k.status = 'active';
  if v_org is null then return 0; end if;
  select * into s from public.kid_stats where kid_id = p_kid;
  if s.kid_id is null then return 0; end if;
  for c in
    select * from public.collectibles x
    where x.criteria ->> 'type' <> 'award' and (not x.faith or v_faith)
      and not exists (select 1 from public.kid_collectibles kc where kc.kid_id = p_kid and kc.code = x.code)
    order by x.sort
  loop
    v_min := case when c.criteria ->> 'type' = 'level' then null else (c.criteria ->> 'min')::int end;
    v_ok := case c.criteria ->> 'type'
      when 'visits' then s.visits >= v_min
      when 'streak' then s.streak_best >= v_min
      when 'level' then s.points_total >= coalesce((select min_points from public.levels where code = c.criteria ->> 'min'), 2147483647)
      when 'source' then (select count(*) from public.point_events e
                          where e.kid_id = p_kid and e.source in (select jsonb_array_elements_text(c.criteria -> 'sources'))) >= v_min
      when 'quests' then (select count(*) from public.quests q
                          where exists (select 1 from public.quest_steps st where st.quest_id = q.id)
                            and not exists (select 1 from public.quest_steps st where st.quest_id = q.id
                                            and not exists (select 1 from public.quest_progress qp where qp.kid_id = p_kid and qp.step_id = st.id))) >= v_min
      when 'verses_heard' then (select count(*) from public.verse_recordings r where r.kid_id = p_kid and r.status = 'heard') >= v_min
      else false
    end;
    if v_ok then
      insert into public.kid_collectibles (organization_id, kid_id, code, how) values (v_org, p_kid, c.code, 'earned') on conflict do nothing;
      v_n := v_n + 1;
    end if;
  end loop;
  return v_n;
end;
$$;

create function app.kid_stats_collectibles() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  perform app.evaluate_collectibles(new.kid_id);
  return null;
end;
$$;
create trigger kid_stats_collectibles after insert or update on public.kid_stats for each row execute function app.kid_stats_collectibles();

create function app.verse_heard_collectibles() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.status = 'heard' and old.status is distinct from 'heard' then
    perform app.evaluate_collectibles(new.kid_id);
  end if;
  return null;
end;
$$;
create trigger verse_recordings_collectibles after update of status on public.verse_recordings for each row execute function app.verse_heard_collectibles();

-- A teacher or Org Admin gives a kid a leader-only item (Bloom, Big Heart).
-- Each kid can own an item once; each adult can give at most 10 a day.
create function public.award_collectible(p_kid uuid, p_code text, p_note text default null) returns void
language plpgsql security definer set search_path = ''
as $$
declare v_org uuid; v_today integer; v_name text;
begin
  select organization_id into v_org from public.kids where id = p_kid and status = 'active';
  if v_org is null or not app.has_org_role(v_org, array['org_admin', 'teacher']::public.org_role[]) then raise exception 'not_allowed'; end if;
  if not app.org_is_writable(v_org) then raise exception 'organization_not_active'; end if;
  select name into v_name from public.collectibles where code = p_code and awardable;
  if v_name is null then raise exception 'not_awardable'; end if;
  if exists (select 1 from public.kid_collectibles where kid_id = p_kid and code = p_code) then raise exception 'already_owned'; end if;
  select count(*) into v_today from public.kid_collectibles
  where awarded_by = auth.uid() and how = 'award' and earned_at > now() - interval '1 day';
  if v_today >= 10 then raise exception 'award_limit_reached'; end if;
  insert into public.kid_collectibles (organization_id, kid_id, code, how, awarded_by, note)
  values (v_org, p_kid, p_code, 'award', auth.uid(), left(nullif(btrim(p_note), ''), 140));
  perform app.audit(v_org, auth.uid(), 'kid.collectible_awarded', 'kid', p_kid::text, jsonb_build_object('code', p_code));
end;
$$;

-- ---------------------------------------------------------------------------
-- the parent's weekly report shows new items
-- ---------------------------------------------------------------------------

create function app.collectibles_week(p_kid uuid, p_from timestamptz, p_to timestamptz) returns jsonb
language sql stable security definer set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object('code', c.code, 'name', c.name, 'icon', c.icon, 'color', c.color,
                                               'how', kc.how, 'how_to', c.how_to, 'note', kc.note) order by kc.earned_at), '[]'::jsonb)
  from public.kid_collectibles kc join public.collectibles c on c.code = kc.code
  where kc.kid_id = p_kid and kc.how <> 'legacy' and kc.earned_at >= p_from and kc.earned_at < p_to
$$;

create or replace function public.kid_report(p_kid uuid, p_week date default null) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  k public.kids%rowtype; o public.organizations%rowtype;
  v_ws date; v_from timestamptz; v_to timestamptz; v_total integer; v_lvl public.levels; v_next public.levels;
begin
  select * into k from public.kids where id = p_kid and status = 'active';
  if k.id is null or not app.can_see_kid(k.organization_id, k.id) then raise exception 'not_allowed'; end if;
  select * into o from public.organizations where id = k.organization_id;
  v_ws := date_trunc('week', coalesce(p_week, app.org_today(o.id))::timestamp)::date;
  v_from := v_ws::timestamp at time zone o.timezone;
  v_to := (v_ws + 7)::timestamp at time zone o.timezone;
  select coalesce(points_total, 0) into v_total from public.kid_stats where kid_id = k.id;
  v_total := coalesce(v_total, 0);
  v_lvl := app.level_of(v_total);
  select * into v_next from public.levels where min_points > v_total order by min_points limit 1;
  return jsonb_build_object(
    'kid', jsonb_build_object('id', k.id, 'first_name', k.first_name, 'last_initial', k.last_initial,
                              'class', (select name from public.classes where id = k.class_id)),
    'club', jsonb_build_object('name', o.name, 'slug', o.slug, 'faith_mode', o.faith_mode),
    'week_start', v_ws, 'week_end', v_ws + 6,
    'points_week', (select coalesce(sum(points), 0) from public.point_events where kid_id = k.id and at >= v_from and at < v_to),
    'stars_week', (select count(*) from public.point_events where kid_id = k.id and source = 'teacher_star' and at >= v_from and at < v_to),
    'visits_week', (select count(*) from public.activity_days where kid_id = k.id and day >= v_ws and day < v_ws + 7),
    'checkins_week', (select count(*) from public.attendance where kid_id = k.id and day >= v_ws and day < v_ws + 7),
    'points_total', v_total,
    'streak_current', (select coalesce(streak_current, 0) from public.kid_stats where kid_id = k.id),
    'streak_best', (select coalesce(streak_best, 0) from public.kid_stats where kid_id = k.id),
    'level', v_lvl.name,
    'next_level', v_next.name,
    'points_to_next', case when v_next.code is null then null else v_next.min_points - v_total end,
    'badges_week', (select coalesce(jsonb_agg(jsonb_build_object('name', b.name, 'icon', b.icon) order by kb.earned_at), '[]'::jsonb)
                    from public.kid_badges kb join public.badges b on b.id = kb.badge_id
                    where kb.kid_id = k.id and kb.earned_at >= v_from and kb.earned_at < v_to),
    'work', (select coalesce(jsonb_agg(jsonb_build_object('title', a.title, 'submitted_at', s.submitted_at, 'grade', s.grade, 'feedback', s.feedback) order by s.submitted_at), '[]'::jsonb)
             from public.submissions s join public.assignments a on a.id = s.assignment_id
             where s.kid_id = k.id and ((s.submitted_at >= v_from and s.submitted_at < v_to) or (s.graded_at >= v_from and s.graded_at < v_to))),
    'lessons', (select coalesce(jsonb_agg(jsonb_build_object('id', l.id, 'title', l.title, 'memory_verse', case when o.faith_mode then l.memory_verse end,
                                                            'talk', l.take_home_talk, 'do', l.take_home_do, 'pray', l.take_home_pray) order by coalesce(l.lesson_date, l.created_at::date)), '[]'::jsonb)
                from public.lessons l
                where l.organization_id = k.organization_id and l.status = 'published'
                  and (l.class_id is null or l.class_id = k.class_id)
                  and coalesce(l.lesson_date, (l.created_at at time zone o.timezone)::date) >= v_ws
                  and coalesce(l.lesson_date, (l.created_at at time zone o.timezone)::date) < v_ws + 7),
    'collectibles_week', app.collectibles_week(k.id, v_from, v_to),
    'certificates_week', (select coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'title', c.title) order by c.issued_at), '[]'::jsonb)
                          from public.certificates c where c.kid_id = k.id and c.issued_at >= v_from and c.issued_at < v_to)
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- keep what kids already had under the old points rule
-- ---------------------------------------------------------------------------

insert into public.kid_collectibles (organization_id, kid_id, code, how, earned_at)
select k.organization_id, k.id, c.code, 'legacy', now()
from public.kids k
join public.kid_stats s on s.kid_id = k.id
join public.organizations o on o.id = k.organization_id
join public.collectibles c on c.min_points <= s.points_total and not c.faith
on conflict do nothing;

-- then anything they have genuinely earned already
select app.evaluate_collectibles(id) from public.kids where status = 'active';

-- ---------------------------------------------------------------------------
-- grants
-- ---------------------------------------------------------------------------

revoke execute on function public.award_collectible(uuid, text, text) from public, anon;
grant execute on function public.award_collectible(uuid, text, text) to authenticated;
revoke execute on function app.evaluate_collectibles(uuid), app.collectibles_week(uuid, timestamptz, timestamptz),
  app.collectible_set_check(), app.kid_stats_collectibles(), app.verse_heard_collectibles() from public, anon, authenticated;
grant execute on all functions in schema app to service_role;
grant execute on all functions in schema public to service_role;
