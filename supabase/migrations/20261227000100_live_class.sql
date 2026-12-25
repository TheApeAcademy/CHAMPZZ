-- My Class with everyone in it, and one big thing each club builds together.
--
-- A child sees the first names and Champs of their own class and nobody else.
-- There is nothing to type and nothing to say: a child can only wave, clap or
-- put a hand up, and only while a teacher has the classroom open.

-- ---------------------------------------------------------------------------
-- the live classroom
-- ---------------------------------------------------------------------------
create table public.class_rooms (
  class_id uuid primary key,
  organization_id uuid not null,
  opened_by uuid references auth.users (id) on delete set null,
  opened_at timestamptz not null default now(),
  closes_at timestamptz not null,
  board text not null default '' check (char_length(board) <= 120),
  signal text check (signal in ('cheer', 'calm')),
  signal_at timestamptz,
  foreign key (organization_id, class_id) references public.classes (organization_id, id) on delete cascade
);
create index class_rooms_org on public.class_rooms (organization_id);
create index class_rooms_opened_by on public.class_rooms (opened_by);

create table public.class_presence (
  kid_id uuid primary key,
  organization_id uuid not null,
  class_id uuid not null,
  seen_at timestamptz not null default now(),
  act text check (act in ('wave', 'clap', 'hand')),
  act_at timestamptz,
  foreign key (organization_id, kid_id) references public.kids (organization_id, id) on delete cascade,
  foreign key (organization_id, class_id) references public.classes (organization_id, id) on delete cascade
);
create index class_presence_class on public.class_presence (class_id, seen_at);
create index class_presence_org_kid on public.class_presence (organization_id, kid_id);

-- Read and written only through the functions below.
alter table public.class_rooms enable row level security;
alter table public.class_presence enable row level security;
revoke all on public.class_rooms, public.class_presence from anon, authenticated;

-- The children in one class, in an order that never changes, so everyone keeps their desk.
create function app.class_seats(p_class uuid, p_me uuid) returns jsonb
language sql stable security definer set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
      'name', s.first_name, 'avatar', s.avatar, 'me', s.id is not distinct from p_me,
      'here', s.here, 'act', case when s.here then s.act end, 'n', s.n) order by s.n), '[]'::jsonb)
  from (
    select k.id, k.first_name, k.avatar, coalesce(p.class_id = p_class and p.seen_at > now() - interval '20 seconds', false) as here,
           case when p.act = 'hand' or p.act_at > now() - interval '7 seconds' then p.act end as act,
           (row_number() over (order by k.created_at, k.id))::int as n
    from public.kids k left join public.class_presence p on p.kid_id = k.id
    where k.class_id = p_class and k.status = 'active' and k.confirmed_at is not null
    order by k.created_at, k.id limit 40
  ) s
$$;

-- A child looks round their own classroom. p_here says they are inside it now.
create function public.my_class_room(p_here boolean default false, p_act text default null) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare k record; r public.class_rooms%rowtype; v_open boolean;
begin
  select x.id, x.organization_id, x.class_id, x.confirmed_at, c.name into k
  from public.kids x join public.organizations o on o.id = x.organization_id and o.kind <> 'home'
  join public.classes c on c.id = x.class_id and not c.archived
  where x.id = app.my_kid_id();
  if k.id is null then return null; end if;
  -- a child nobody has met yet does not get a list of other children
  if k.confirmed_at is null then return jsonb_build_object('name', k.name, 'waiting', true, 'open', false, 'kids', '[]'::jsonb); end if;
  if p_act is not null and p_act not in ('wave', 'clap', 'hand', 'down') then raise exception 'bad_act'; end if;
  select * into r from public.class_rooms where class_id = k.class_id and closes_at > now();
  v_open := r.class_id is not null;
  if v_open and p_here then
    insert into public.class_presence as p (kid_id, organization_id, class_id, act, act_at)
    values (k.id, k.organization_id, k.class_id, nullif(p_act, 'down'), case when p_act is not null then now() end)
    on conflict (kid_id) do update set organization_id = excluded.organization_id, class_id = excluded.class_id, seen_at = now(),
      act = case when p_act is null then case when p.seen_at < now() - interval '1 minute' then null else p.act end else nullif(p_act, 'down') end,
      act_at = case when p_act is null then p.act_at else now() end;
  end if;
  return jsonb_build_object('name', k.name, 'waiting', false, 'open', v_open, 'board', coalesce(r.board, ''),
    'signal', case when r.signal_at > now() - interval '9 seconds' then r.signal end, 'signalAt', extract(epoch from r.signal_at),
    'kids', app.class_seats(k.class_id, k.id));
end;
$$;

create function app.class_staff(p_class uuid) returns uuid
language plpgsql stable security definer set search_path = ''
as $$
declare v_org uuid;
begin
  select organization_id into v_org from public.classes where id = p_class and not archived;
  if v_org is null or not app.has_org_role(v_org, array['org_admin', 'teacher']::public.org_role[]) then raise exception 'not_allowed'; end if;
  return v_org;
end;
$$;

-- What the teacher sees: who is in, and whose hand is up.
create function public.class_room_for_staff(p_class uuid) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare r public.class_rooms%rowtype;
begin
  perform app.class_staff(p_class);
  select * into r from public.class_rooms where class_id = p_class and closes_at > now();
  return jsonb_build_object('open', r.class_id is not null, 'closesAt', r.closes_at, 'board', coalesce(r.board, ''), 'kids', app.class_seats(p_class, null));
end;
$$;

-- Opens for two hours, then shuts itself. Children hear about it once.
create function public.open_class_room(p_class uuid) returns void
language plpgsql security definer set search_path = ''
as $$
declare v_org uuid := app.class_staff(p_class); k record;
begin
  if not app.org_is_writable(v_org) then raise exception 'org_not_writable'; end if;
  if exists (select 1 from public.class_rooms where class_id = p_class and closes_at > now()) then return; end if;
  delete from public.class_presence where class_id = p_class;
  if not exists (select 1 from public.class_rooms where class_id = p_class and opened_at > now() - interval '30 minutes') then
    for k in select x.user_id from public.kids x where x.class_id = p_class and x.status = 'active' and x.confirmed_at is not null and x.user_id is not null loop
      perform app.notify(v_org, k.user_id, 'announcement', 'Your classroom is open', 'Your teacher is waiting for you in Champ Town.', '/k/' || app.org_slug(v_org) || '/town');
    end loop;
  end if;
  insert into public.class_rooms (class_id, organization_id, opened_by, closes_at) values (p_class, v_org, auth.uid(), now() + interval '2 hours')
  on conflict (class_id) do update set opened_by = excluded.opened_by, opened_at = now(), closes_at = excluded.closes_at, board = '', signal = null, signal_at = null;
end;
$$;

create function public.close_class_room(p_class uuid) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  perform app.class_staff(p_class);
  update public.class_rooms set closes_at = now() where class_id = p_class and closes_at > now();
  delete from public.class_presence where class_id = p_class;
end;
$$;

-- Write on the board, cheer for everyone, ask for quiet, or put all the hands down.
create function public.class_room_say(p_class uuid, p_board text default null, p_signal text default null) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  perform app.class_staff(p_class);
  if p_signal is not null and p_signal not in ('cheer', 'calm', 'hands') then raise exception 'bad_signal'; end if;
  if p_signal = 'hands' then update public.class_presence set act = null where class_id = p_class; return; end if;
  update public.class_rooms set board = coalesce(left(btrim(p_board), 120), board),
    signal = coalesce(p_signal, signal), signal_at = case when p_signal is null then signal_at else now() end
  where class_id = p_class and closes_at > now();
end;
$$;

-- ---------------------------------------------------------------------------
-- building something together
-- ---------------------------------------------------------------------------
create table public.town_builds (
  organization_id uuid not null references public.organizations (id) on delete cascade,
  project smallint not null check (project between 0 and 20),
  planks integer not null default 0 check (planks >= 0),
  goal integer not null check (goal > 0),
  done_at timestamptz,
  primary key (organization_id, project)
);
create table public.town_helps (
  kid_id uuid not null,
  organization_id uuid not null,
  day date not null,
  n smallint not null check (n between 1 and 3),
  primary key (kid_id, day),
  foreign key (organization_id, kid_id) references public.kids (organization_id, id) on delete cascade
);
create index town_helps_org_kid on public.town_helps (organization_id, kid_id);
alter table public.town_builds enable row level security;
alter table public.town_helps enable row level security;
revoke all on public.town_builds, public.town_helps from anon, authenticated;

-- Everyone in a club adds planks to the same thing, three a day each. The size
-- of the job fits the size of the club. Nobody is ranked and nobody is named.
create function public.town_build(p_help boolean default false) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare v_kid uuid := app.my_kid_id(); v_org uuid; v_day date; b public.town_builds%rowtype; v_n integer; v_goal integer; v_late boolean := false; c_last constant integer := 1;
begin
  if v_kid is null then raise exception 'not_allowed'; end if;
  select k.organization_id, (now() at time zone o.timezone)::date into v_org, v_day from public.kids k join public.organizations o on o.id = k.organization_id where k.id = v_kid;
  select * into b from public.town_builds where organization_id = v_org order by project desc limit 1;
  if b.project is null or (b.done_at < now() - interval '1 day' and b.project < c_last) then
    select greatest(30, least(900, count(*)::int * 12)) into v_goal from public.kids where organization_id = v_org and status = 'active';
    insert into public.town_builds (organization_id, project, goal) values (v_org, coalesce(b.project + 1, 0), v_goal) on conflict do nothing;
    select * into b from public.town_builds where organization_id = v_org order by project desc limit 1;
  end if;
  select n into v_n from public.town_helps where kid_id = v_kid and day = v_day;
  if p_help and b.done_at is null and coalesce(v_n, 0) < 3 then
    if app.needs_grown_up(v_kid) then v_late := true;
    else
      insert into public.town_helps as h (kid_id, organization_id, day, n) values (v_kid, v_org, v_day, 1)
      on conflict (kid_id, day) do update set n = h.n + 1 where h.n < 3 returning n into v_n;
      if found then
        update public.town_builds set planks = least(goal, planks + 1), done_at = case when planks + 1 >= goal then now() end
        where organization_id = v_org and project = b.project returning * into b;
      end if;
      delete from public.town_helps where kid_id = v_kid and day < v_day - 7;
    end if;
  end if;
  return jsonb_build_object('project', b.project, 'planks', b.planks, 'goal', b.goal, 'done', b.done_at is not null, 'mine', coalesce(v_n, 0), 'later', v_late);
end;
$$;

revoke all on function app.class_seats(uuid, uuid), app.class_staff(uuid) from public;
revoke all on function public.my_class_room(boolean, text), public.class_room_for_staff(uuid), public.open_class_room(uuid), public.close_class_room(uuid),
  public.class_room_say(uuid, text, text), public.town_build(boolean) from public, anon;
grant execute on function public.my_class_room(boolean, text), public.class_room_for_staff(uuid), public.open_class_room(uuid), public.close_class_room(uuid),
  public.class_room_say(uuid, text, text), public.town_build(boolean) to authenticated;
