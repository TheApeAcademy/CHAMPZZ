-- Champ Town that remembers: each kid's own house, puppy, garden and friends.
-- Under 13s are guests until a grown-up or their club says yes. A club names
-- the adult who reads Talk to Someone.

-- ---------------------------------------------------------------------------
-- a kid's town
-- ---------------------------------------------------------------------------
create table public.kid_towns (
  kid_id uuid primary key,
  organization_id uuid not null,
  state jsonb not null check (jsonb_typeof(state) = 'object' and pg_column_size(state) <= 16384),
  updated_at timestamptz not null default now(),
  foreign key (organization_id, kid_id) references public.kids (organization_id, id) on delete cascade
);
create index kid_towns_org on public.kid_towns (organization_id);
alter table public.kid_towns enable row level security;
revoke all on public.kid_towns from anon, authenticated;
grant select on public.kid_towns to authenticated;
create policy kid_towns_own on public.kid_towns for select to authenticated using (kid_id = app.my_kid_id());

-- False means nothing was kept: a young child with no grown-up yet.
create function public.save_my_town(p_state jsonb) returns boolean
language plpgsql security definer set search_path = ''
as $$
declare v_kid uuid := app.my_kid_id();
begin
  if v_kid is null then raise exception 'not_allowed'; end if;
  if app.needs_grown_up(v_kid) then return false; end if;
  if jsonb_typeof(p_state) is distinct from 'object' or length(p_state::text) > 16000 then raise exception 'bad_town'; end if;
  insert into public.kid_towns (kid_id, organization_id, state) select k.id, k.organization_id, p_state from public.kids k where k.id = v_kid
  on conflict (kid_id) do update set state = excluded.state, organization_id = excluded.organization_id, updated_at = now();
  return true;
end;
$$;

-- ---------------------------------------------------------------------------
-- under 13: a grown-up or a club first
-- ---------------------------------------------------------------------------
do $$
declare d text := pg_get_functiondef('public.svc_open_kid_account(text, text, text, text)'::regprocedure); n text;
begin
  n := replace(d, $a$if p_pin !~$a$, $b$if p_band = 'under_13' and nullif(btrim(coalesce(p_join_code, '')), '') is null then raise exception 'grown_up_first'; end if;
  if p_pin !~$b$);
  if n = d then raise exception 'svc_open_kid_account not changed'; end if;
  execute n;
  -- Thirty wrong taps from one address used to lock out a whole church on one
  -- Wi-Fi. Each child's own account still locks after five.
  d := pg_get_functiondef('app.kid_verify_pin(text, text, text, text)'::regprocedure);
  n := replace(d, 'v_ip_fails >= 30', 'v_ip_fails >= 150');
  if n = d then raise exception 'kid_verify_pin not changed'; end if;
  execute n;
end;
$$;

-- ---------------------------------------------------------------------------
-- who reads Talk to Someone
-- ---------------------------------------------------------------------------
alter table public.organizations add column talk_lead uuid references auth.users (id) on delete set null;
create index organizations_talk_lead on public.organizations (talk_lead);

-- Only counts while they are still an active leader or teacher here.
create function app.talk_lead(p_org uuid) returns uuid
language sql stable security definer set search_path = ''
as $$
  select o.talk_lead from public.organizations o
  where o.id = p_org and exists (select 1 from public.memberships m where m.organization_id = o.id and m.user_id = o.talk_lead and m.status = 'active' and m.role in ('org_admin', 'teacher'))
$$;
create function app.talk_readers(p_org uuid, p_class uuid) returns setof uuid
language sql stable security definer set search_path = ''
as $$
  select * from app.concern_handlers(p_org, p_class)
  union select l from app.talk_lead(p_org) l where l is not null
$$;
create or replace function app.concern_handler(p_org uuid, p_class uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select app.has_org_role(p_org, array['org_admin']::public.org_role[])
      or (app.has_org_role(p_org, array['teacher']::public.org_role[]) and (
            coalesce(app.talk_lead(p_org) = auth.uid(), false)
            or (p_class is not null and exists (select 1 from public.class_teachers ct where ct.class_id = p_class and ct.user_id = auth.uid()))))
$$;
do $$
declare f text; d text; n text;
begin
  foreach f in array array['public.submit_concern(text, boolean)', 'public.reply_to_concern(uuid, text)'] loop
    d := pg_get_functiondef(f::regprocedure);
    n := replace(d, 'app.concern_handlers(', 'app.talk_readers(');
    if n = d then raise exception '% not changed', f; end if;
    execute n;
  end loop;
end;
$$;

create function public.set_talk_lead(p_org uuid, p_user uuid) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if not app.has_org_role(p_org, array['org_admin']::public.org_role[]) then raise exception 'not_allowed'; end if;
  if not exists (select 1 from public.memberships m where m.organization_id = p_org and m.user_id = p_user and m.status = 'active' and m.role in ('org_admin', 'teacher')) then
    raise exception 'not_a_leader';
  end if;
  update public.organizations set talk_lead = p_user where id = p_org;
  perform app.audit(p_org, auth.uid(), 'talk.lead_set', 'user', p_user::text, '{}'::jsonb);
end;
$$;

-- For staff: who it is. For a kid: the name of the grown-up who will read it.
create function public.my_talk_lead(p_org uuid default null) returns table (user_id uuid, full_name text)
language sql stable security definer set search_path = ''
as $$
  select p.id, p.full_name from public.profiles p
  where p.id = app.talk_lead(coalesce(app.my_kid_org(), case when app.has_org_role(p_org, array['org_admin', 'teacher']::public.org_role[]) then p_org end))
$$;

do $$
declare f text;
begin
  foreach f in array array['app.talk_lead(uuid)', 'app.talk_readers(uuid, uuid)', 'public.save_my_town(jsonb)', 'public.set_talk_lead(uuid, uuid)', 'public.my_talk_lead(uuid)'] loop
    execute format('revoke execute on function %s from public, anon, authenticated', f);
    execute format('grant execute on function %s to service_role', f);
  end loop;
end;
$$;
grant execute on function public.save_my_town(jsonb), public.set_talk_lead(uuid, uuid), public.my_talk_lead(uuid) to authenticated;
