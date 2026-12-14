-- Champzz is free for everyone (Banks, 2026-12-14).
--
-- Every account and every org gets full access: no plan gating, no kid limits,
-- no trial expiry, no grace / read-only lifecycle. The payment machinery is
-- kept, behind ONE switch: app.settings.payments_enabled (default false).
-- To bring paid plans back:
--   update app.settings set payments_enabled = true;   (plus PAYMENTS_ENABLED=true in the app env)
-- app is a private schema, so no client can read or flip the switch.

create table app.settings (
  id boolean primary key default true check (id),
  payments_enabled boolean not null default false
);
insert into app.settings default values;
revoke all on app.settings from public, anon, authenticated;

create function app.payments_enabled() returns boolean
language sql stable security definer set search_path = ''
as $$ select coalesce((select s.payments_enabled from app.settings s), false) $$;
grant execute on function app.payments_enabled() to anon, authenticated, service_role;

-- Writable means "not suspended" while Champzz is free. Suspension stays: it
-- is a safety tool for Super Admin, not a billing state.
create or replace function app.org_is_writable(p_org uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select case when app.payments_enabled()
    then coalesce(app.org_status(p_org) in ('active', 'grace'), false)
    else coalesce(app.org_status(p_org) <> 'suspended', false) end
$$;

-- null = no kid limit. Every caller compares with >=, and a null comparison
-- never raises kid_limit_reached.
create or replace function app.org_kid_limit(p_org uuid) returns integer
language sql stable security definer set search_path = ''
as $$
  select case when app.payments_enabled() then (
    select coalesce(s.kid_limit_override, p.kid_limit, 0)
    from public.subscriptions s join public.plans p on p.id = s.plan_id
    where s.organization_id = p_org)
  else null end
$$;

-- Every feature (Champ Buddy included) for every org.
create or replace function app.org_has_feature(p_org uuid, p_key text) returns boolean
language sql stable security definer set search_path = ''
as $$
  select case when app.payments_enabled() then coalesce((
    select f.enabled from public.subscriptions s
    join public.plan_features f on f.plan_id = s.plan_id and f.feature_key = p_key
    where s.organization_id = p_org), false)
  else true end
$$;

-- No expiry: the daily job does nothing while Champzz is free.
create or replace function app.lifecycle_tick(p_now timestamptz default now()) returns integer
language plpgsql security definer set search_path = ''
as $$
declare r record; n integer := 0;
begin
  if not app.payments_enabled() then return 0; end if;
  for r in
    select o.id, s.current_period_end from public.organizations o
    join public.subscriptions s on s.organization_id = o.id
    where o.status = 'active' and s.current_period_end < p_now
    for update of o
  loop
    update public.organizations set status = 'grace', updated_at = p_now where id = r.id;
    update public.subscriptions set grace_until = r.current_period_end + interval '7 days', updated_at = p_now where organization_id = r.id;
    perform app.audit(r.id, null, 'organization.grace_started', 'organization', r.id::text, '{}'::jsonb);
    n := n + 1;
  end loop;
  for r in
    select o.id from public.organizations o
    join public.subscriptions s on s.organization_id = o.id
    where o.status = 'grace' and s.grace_until < p_now
    for update of o
  loop
    update public.organizations set status = 'read_only', updated_at = p_now where id = r.id;
    perform app.audit(r.id, null, 'organization.read_only', 'organization', r.id::text, '{}'::jsonb);
    n := n + 1;
  end loop;
  return n;
end;
$$;

-- Safety net: many functions check `status in ('active', 'grace')` directly.
-- While free, no org can sit in a billing state (pending, grace, read_only):
-- any write that would put it there lands on active instead.
create function app.free_org_status() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if not app.payments_enabled() and new.status in ('pending', 'grace', 'read_only') then
    new.status := 'active';
  end if;
  return new;
end;
$$;
create trigger organizations_free_status before insert or update of status on public.organizations
for each row execute function app.free_org_status();

-- New clubs: no 14-day trial and no 15-kid cap while free.
alter table public.subscriptions drop constraint if exists subscriptions_provider_check;
alter table public.subscriptions add constraint subscriptions_provider_check
  check (provider in ('flutterwave', 'stripe', 'manual', 'trial', 'free'));

create or replace function public.create_organization(
  p_name text, p_slug text, p_kind text, p_country text default 'NG',
  p_timezone text default 'Africa/Lagos', p_currency text default 'NGN', p_faith_mode boolean default true
) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare v_org uuid; v_uid uuid := auth.uid(); v_free boolean := not app.payments_enabled();
begin
  if v_uid is null or not exists (select 1 from public.profiles where id = v_uid) then
    raise exception 'not_allowed';
  end if;
  if p_kind not in ('church', 'club', 'school', 'other') then raise exception 'bad_kind'; end if;
  if (select count(*) from public.memberships where user_id = v_uid and role = 'org_admin') >= 5 then
    raise exception 'too_many_organizations';
  end if;
  if not exists (select 1 from pg_catalog.pg_timezone_names where name = p_timezone) then
    raise exception 'bad_timezone';
  end if;
  insert into public.organizations (name, slug, kind, status, country, timezone, billing_currency, faith_mode, created_by)
  values (btrim(p_name), lower(btrim(p_slug)), p_kind, 'active', upper(p_country), p_timezone, p_currency, p_faith_mode, v_uid)
  returning id into v_org;
  insert into public.org_branding (organization_id) values (v_org);
  insert into public.memberships (organization_id, user_id, role) values (v_org, v_uid, 'org_admin');
  if v_free then
    insert into public.subscriptions (organization_id, plan_id, billing_interval, currency, current_period_start, current_period_end, kid_limit_override, provider)
    select v_org, id, 'month', p_currency, now(), now() + interval '100 years', null, 'free' from public.plans where code = 'pro';
  else
    insert into public.subscriptions (organization_id, plan_id, billing_interval, currency, current_period_start, current_period_end, kid_limit_override, provider)
    select v_org, id, 'month', p_currency, now(), now() + interval '14 days', 15, 'trial' from public.plans where code = 'starter';
  end if;
  perform app.new_join_code(v_org, v_uid);
  perform app.audit(v_org, v_uid, 'organization.created', 'organization', v_org::text,
                    jsonb_build_object('slug', lower(btrim(p_slug)), 'free', v_free));
  return v_org;
end;
$$;

-- Existing clubs: everyone back on, trials become free, nobody capped.
update public.organizations set status = 'active', updated_at = now()
where status in ('pending', 'grace', 'read_only');

update public.subscriptions s
set provider = 'free', kid_limit_override = null, grace_until = null,
    plan_id = (select id from public.plans where code = 'pro'),
    current_period_end = now() + interval '100 years', updated_at = now()
where s.provider = 'trial';

insert into public.subscriptions (organization_id, plan_id, billing_interval, currency, current_period_start, current_period_end, provider)
select o.id, p.id, 'month', o.billing_currency, now(), now() + interval '100 years', 'free'
from public.organizations o cross join public.plans p
where p.code = 'pro' and o.kind <> 'home' and not exists (select 1 from public.subscriptions s where s.organization_id = o.id);

-- Orgs that went pending/grace/read_only without a join code get one.
select app.new_join_code(o.id, null) from public.organizations o
where o.status = 'active' and o.kind <> 'home' and not o.demo and not exists (select 1 from public.join_codes j where j.organization_id = o.id and j.active);
