-- CHZ-SEC-003: throttle adult sign-up per IP. The username path uses the admin
-- API, which skips Supabase's own sign-up limits, so the app limits it here.
-- Service role only.
create table public.signup_attempts (
  id bigint generated always as identity primary key,
  ip text not null,
  at timestamptz not null default now()
);
create index signup_attempts_ip_idx on public.signup_attempts (ip, at desc);
alter table public.signup_attempts enable row level security;
revoke all on public.signup_attempts from public, anon, authenticated;

-- Records an attempt and says whether it may go ahead:
-- at most 10 sign-ups per IP in 10 minutes and 50 per IP in 24 hours (a church
-- onboarding its team on one Wi-Fi stays well inside this).
create function app.signup_allowed(p_ip text) returns boolean
language plpgsql security definer set search_path = ''
as $$
declare v_short integer; v_day integer;
begin
  select count(*) filter (where a.at > now() - interval '10 minutes'), count(*)
    into v_short, v_day
  from public.signup_attempts a
  where a.ip = p_ip and a.at > now() - interval '24 hours';
  if v_short >= 10 or v_day >= 50 then return false; end if;
  insert into public.signup_attempts (ip) values (left(p_ip, 64));
  delete from public.signup_attempts where at < now() - interval '2 days';
  return true;
end;
$$;
revoke execute on function app.signup_allowed(text) from public, anon, authenticated;
grant execute on function app.signup_allowed(text) to service_role;

create function public.svc_signup_allowed(p_ip text) returns boolean
language sql security definer set search_path = ''
as $$ select app.signup_allowed(p_ip) $$;
revoke execute on function public.svc_signup_allowed(text) from public, anon, authenticated;
grant execute on function public.svc_signup_allowed(text) to service_role;

-- CHZ-SEC-004: check the caller's role before revealing the kid's state.
create or replace function public.approve_kid(p_kid uuid) returns void
language plpgsql security definer set search_path = ''
as $$
declare v_org uuid; v_status public.kid_status; v_limit integer; v_active integer;
begin
  select organization_id into v_org from public.kids where id = p_kid;
  if v_org is null or not app.has_org_role(v_org, array['org_admin', 'teacher']::public.org_role[]) then
    raise exception 'not_allowed';
  end if;
  perform 1 from public.organizations where id = v_org for update;
  select status into v_status from public.kids where id = p_kid;
  if v_status is distinct from 'pending' then raise exception 'kid_not_pending'; end if;
  if not app.org_is_writable(v_org) then raise exception 'organization_not_active'; end if;
  v_limit := app.org_kid_limit(v_org);
  select count(*) into v_active from public.kids where organization_id = v_org and status = 'active';
  if v_active >= v_limit then raise exception 'kid_limit_reached'; end if;
  update public.kids set status = 'active' where id = p_kid;
  perform app.audit(v_org, auth.uid(), 'kid.approved', 'kid', p_kid::text, '{}'::jsonb);
end;
$$;
