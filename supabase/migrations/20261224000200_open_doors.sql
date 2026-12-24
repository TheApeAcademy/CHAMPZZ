-- Open doors: kids make their own account, everyone can get back in without an
-- email, anyone can delete their account, two-step sign-in is enforced here as
-- well as in the app, old data is cleared, and Champ Buddy (AI) is gone.

-- ---------------------------------------------------------------------------
-- Champ Buddy is removed, with everything it stored.
-- ---------------------------------------------------------------------------
drop function public.svc_log_ai(uuid, text, text, boolean);
drop function public.ai_status();
drop function public.set_ai_consent(uuid, boolean);
drop table public.ai_messages;
drop table public.ai_consents;
alter table public.organizations drop column ai_enabled;
delete from public.plan_features where feature_key = 'ai_companion';
delete from public.notifications where kind = 'ai_flag';

-- ---------------------------------------------------------------------------
-- Two-step sign-in. Once someone has set it up, a password alone no longer
-- opens club or platform powers, even straight against the API. Platform
-- admins must have it.
-- ---------------------------------------------------------------------------
create function app.second_step_ok() returns boolean
language sql stable security definer set search_path = ''
as $$
  select coalesce(auth.jwt() ->> 'aal', 'aal1') = 'aal2'
      or not exists (select 1 from auth.mfa_factors f where f.user_id = auth.uid() and f.status = 'verified')
$$;
revoke execute on function app.second_step_ok() from public, anon, authenticated;

create or replace function app.is_platform_admin() returns boolean
language sql stable security definer set search_path = ''
as $$
  select coalesce(auth.jwt() ->> 'aal', 'aal1') = 'aal2'
     and exists (select 1 from public.platform_admins where user_id = auth.uid())
$$;

create or replace function app.has_org_role(p_org uuid, p_roles public.org_role[]) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.memberships m
    where m.organization_id = p_org and m.user_id = auth.uid()
      and m.status = 'active' and m.role = any (p_roles)
  ) and app.second_step_ok()
$$;

create or replace function app.is_guardian_of(p_kid uuid) returns boolean
language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.guardians g where g.kid_id = p_kid and g.user_id = auth.uid()) and app.second_step_ok() $$;

-- ---------------------------------------------------------------------------
-- Recovery codes: the way back in for anyone without an email. One live code
-- per person, shown once, stored hashed, used once.
-- ---------------------------------------------------------------------------
create table public.recovery_codes (
  user_id uuid primary key references auth.users (id) on delete cascade,
  code_hash text not null,
  created_at timestamptz not null default now()
);
alter table public.recovery_codes enable row level security;
revoke all on public.recovery_codes from public, anon, authenticated;

create function app.code_hash(p_code text) returns text
language sql immutable set search_path = ''
as $$ select encode(extensions.digest(regexp_replace(upper(p_code), '[^A-Z0-9]', '', 'g'), 'sha256'), 'hex') $$;

-- 12 characters from 31 is about 59 bits, so a plain hash is enough.
create function public.svc_issue_recovery_code(p_user uuid) returns text
language plpgsql security definer set search_path = ''
as $$
declare c text := app.random_code(12);
begin
  insert into public.recovery_codes (user_id, code_hash) values (p_user, app.code_hash(c))
  on conflict (user_id) do update set code_hash = excluded.code_hash, created_at = now();
  return substr(c, 1, 4) || '-' || substr(c, 5, 4) || '-' || substr(c, 9, 4);
end;
$$;

-- 'ok' uses the code up. Unknown people and wrong codes look the same.
create function public.svc_use_recovery_code(p_user uuid, p_code text, p_ip text) returns text
language plpgsql security definer set search_path = ''
as $$
declare v boolean;
begin
  if (select count(*) from public.kid_login_attempts a where a.ip = p_ip and a.username = '(recovery)' and not a.success
      and a.at > now() - interval '10 minutes') >= 10 then return 'limited'; end if;
  delete from public.recovery_codes where user_id = p_user and code_hash = app.code_hash(p_code) returning true into v;
  insert into public.kid_login_attempts (username, ip, success) values ('(recovery)', left(p_ip, 64), coalesce(v, false));
  return case when v then 'ok' else 'no' end;
end;
$$;

create function public.svc_user_by_email(p_email text) returns uuid
language sql stable security definer set search_path = ''
as $$ select id from auth.users where email = lower(btrim(p_email)) $$;

create function public.svc_kid_user_by_username(p_username text) returns uuid
language sql stable security definer set search_path = ''
as $$ select case when count(*) = 1 then min(user_id::text)::uuid end from public.kids where username = lower(btrim(p_username)) and status = 'active' $$;

-- The recovery code was right: the kid picks new pictures.
create function public.svc_kid_new_pin(p_user uuid, p_pin text) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if p_pin !~ '^(1[01]|[0-9])(-(1[01]|[0-9])){3}$' then raise exception 'bad_pin'; end if;
  update public.kid_credentials c set pin_hash = extensions.crypt(p_pin, extensions.gen_salt('bf', 8)),
    failed_attempts = 0, lockouts = 0, locked_until = null, updated_at = now()
  from public.kids k where k.id = c.kid_id and k.user_id = p_user and k.status = 'active';
  if not found then raise exception 'not_allowed'; end if;
end;
$$;

-- Parents can set new pictures too, not only staff.
create or replace function public.reset_kid_pin(p_kid uuid, p_pin text) returns void
language plpgsql security definer set search_path = ''
as $$
declare v_org uuid;
begin
  if p_pin !~ '^(1[01]|[0-9])(-(1[01]|[0-9])){3}$' then raise exception 'bad_pin'; end if;
  select organization_id into v_org from public.kids where id = p_kid;
  if v_org is null or not (app.has_org_role(v_org, array['org_admin', 'teacher']::public.org_role[]) or app.is_guardian_of(p_kid)) then
    raise exception 'not_allowed';
  end if;
  update public.kid_credentials set pin_hash = extensions.crypt(p_pin, extensions.gen_salt('bf', 8)),
    failed_attempts = 0, lockouts = 0, locked_until = null, updated_at = now()
  where kid_id = p_kid;
  perform app.audit(v_org, auth.uid(), 'kid.pin_reset', 'kid', p_kid::text, '{}'::jsonb);
end;
$$;

-- ---------------------------------------------------------------------------
-- A kid makes their own account. We keep an age band, never the age, and ask
-- for no name: their Champ name is made up from their username. An account at
-- home opens at once. With a club's join code it waits for a club leader.
-- ---------------------------------------------------------------------------
alter table public.kids add column signup_band text check (signup_band in ('under_13', '13_17'));
alter table public.kids add column deleted_at timestamptz;
comment on column public.kids.signup_band is 'Set only when the child made the account themselves.';

alter table public.signup_attempts add column kind text not null default 'adult' check (kind in ('adult', 'kid'));

create or replace function app.signup_allowed(p_ip text) returns boolean
language plpgsql security definer set search_path = ''
as $$
declare v_short integer; v_day integer;
begin
  select count(*) filter (where a.at > now() - interval '10 minutes'), count(*) into v_short, v_day
  from public.signup_attempts a where a.ip = p_ip and a.kind = 'adult' and a.at > now() - interval '24 hours';
  if v_short >= 10 or v_day >= 50 then return false; end if;
  insert into public.signup_attempts (ip) values (left(p_ip, 64));
  delete from public.signup_attempts where at < now() - interval '2 days';
  return true;
end;
$$;

drop function public.svc_start_kid_signup(text, text, text);
drop function app.start_kid_signup(text, text, text);

create function public.svc_open_kid_account(p_band text, p_pin text, p_join_code text, p_ip text)
returns table (kid_id uuid, organization_id uuid, username text, status public.kid_status, club text)
language plpgsql security definer set search_path = ''
as $$
#variable_conflict use_column
declare v_org public.organizations%rowtype; v_code public.join_codes%rowtype; v_kid uuid; v_username text; v_status public.kid_status := 'active';
begin
  if p_band is null or p_band not in ('under_13', '13_17') then raise exception 'bad_age'; end if;
  if p_pin !~ '^(1[01]|[0-9])(-(1[01]|[0-9])){3}$' then raise exception 'bad_pin'; end if;
  -- a whole Sunday class can sign up on one Wi-Fi; a script cannot
  if (select count(*) from public.signup_attempts a where a.ip = p_ip and a.kind = 'kid' and a.at > now() - interval '1 hour') >= 60 then
    raise exception 'too_many_signups';
  end if;
  insert into public.signup_attempts (ip, kind) values (left(p_ip, 64), 'kid');

  if nullif(btrim(coalesce(p_join_code, '')), '') is null then
    select * into v_org from public.organizations o where o.id = app.home_org(true);
  else
    select * into v_code from public.join_codes j where j.code = upper(btrim(p_join_code)) and j.active;
    if not found then raise exception 'invalid_join_code'; end if;
    select * into v_org from public.organizations o where o.id = v_code.organization_id for update;
    if v_org.status not in ('active', 'grace') then raise exception 'organization_not_active'; end if;
    if v_org.joining_paused then raise exception 'joining_paused'; end if;
    if (select count(*) from public.kids k where k.organization_id = v_org.id and k.status = 'pending' and k.signup_band is not null) >= 100 then
      raise exception 'joining_paused';
    end if;
    v_status := 'pending';
  end if;

  v_username := app.new_username(v_org.id);
  insert into public.kids (organization_id, first_name, username, status, confirmed_at, signup_band)
  values (v_org.id, initcap(split_part(v_username, '-', 1)) || ' ' || initcap(split_part(v_username, '-', 2)), v_username, v_status,
          case when v_status = 'active' then now() end, p_band)
  returning id into v_kid;
  insert into public.kid_credentials (kid_id, organization_id, pin_hash)
  values (v_kid, v_org.id, extensions.crypt(p_pin, extensions.gen_salt('bf', 8)));
  if v_status = 'pending' then
    insert into public.registration_events (organization_id, join_code_id, kid_id) values (v_org.id, v_code.id, v_kid);
  end if;
  perform app.audit(v_org.id, null, 'kid.signed_up', 'kid', v_kid::text, jsonb_build_object('status', v_status));
  return query select v_kid, v_org.id, v_username, v_status, case when v_status = 'pending' then v_org.name end;
end;
$$;

-- The leader knows who it is: they add the real first name and confirm a
-- parent or guardian has said yes, which is kept as a paper consent.
create function public.admit_kid(p_kid uuid, p_first_name text, p_last_initial text, p_policy_version text) returns void
language plpgsql security definer set search_path = ''
as $$
declare k public.kids%rowtype;
begin
  select * into k from public.kids where id = p_kid;
  if k.id is null or not app.has_org_role(k.organization_id, array['org_admin', 'teacher']::public.org_role[]) then raise exception 'not_allowed'; end if;
  if k.signup_band is null then raise exception 'kid_not_pending'; end if;
  perform public.approve_kid(p_kid);
  update public.kids set first_name = btrim(p_first_name), last_initial = nullif(upper(btrim(coalesce(p_last_initial, ''))), '') where id = p_kid;
  insert into public.consents (organization_id, kid_id, method, policy_version, recorded_by)
  values (k.organization_id, k.id, 'paper', p_policy_version, auth.uid());
end;
$$;

-- A young child on their own can read, play and collect. Anything they would
-- write or record in their own words waits for a grown-up or a club.
create function app.needs_grown_up(p_kid uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.kids k where k.id = p_kid and k.signup_band = 'under_13'
    and not exists (select 1 from public.consents c where c.kid_id = k.id and c.withdrawn_at is null))
$$;
create function app.guard_own_words() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if app.needs_grown_up(new.kid_id) and (tg_table_name <> 'bible_marks' or nullif(to_jsonb(new) ->> 'note', '') is not null) then
    raise exception 'needs_grown_up';
  end if;
  return new;
end;
$$;
create trigger journal_own_words before insert or update on public.journal_entries for each row execute function app.guard_own_words();
create trigger marks_own_words before insert or update on public.bible_marks for each row execute function app.guard_own_words();
create trigger uploads_own_words before insert on public.kid_uploads for each row execute function app.guard_own_words();
create trigger verses_own_words before insert on public.verse_recordings for each row execute function app.guard_own_words();
create trigger drafts_own_words before insert or update on public.work_drafts for each row execute function app.guard_own_words();

create function public.my_account() returns table (needs_grown_up boolean, has_grown_up boolean, has_recovery boolean)
language sql stable security definer set search_path = ''
as $$
  select coalesce(app.needs_grown_up(app.my_kid_id()), false),
         exists (select 1 from public.guardians g where g.kid_id = app.my_kid_id()),
         exists (select 1 from public.recovery_codes r where r.user_id = auth.uid())
$$;

-- Adding a grown-up is optional. The kid makes a code and hands it over.
create function public.my_grown_up_code() returns text
language plpgsql security definer set search_path = ''
as $$
declare k public.kids%rowtype; c text;
begin
  select * into k from public.kids where id = app.my_kid_id();
  if k.id is null or exists (select 1 from public.guardians g where g.kid_id = k.id) then raise exception 'not_allowed'; end if;
  c := app.random_code(8);
  c := substr(c, 1, 4) || '-' || substr(c, 5, 4);
  insert into public.kid_approvals (kid_id, organization_id, code, expires_at) values (k.id, k.organization_id, c, now() + interval '1 day')
  on conflict (kid_id) do update set code = excluded.code, created_at = now(), expires_at = excluded.expires_at;
  return c;
end;
$$;

create or replace function app.kid_approval_lookup(p_code text)
returns table (kid_id uuid, first_name text, username text)
language sql stable security definer set search_path = ''
as $$
  select k.id, k.first_name, k.username from public.kid_approvals a join public.kids k on k.id = a.kid_id
  where a.code = upper(btrim(p_code)) and a.expires_at > now() and k.status in ('pending', 'active')
    and not exists (select 1 from public.guardians g where g.kid_id = k.id)
$$;

create or replace function app.approve_kid_signup(p_parent uuid, p_code text, p_faith boolean, p_policy_version text, p_scopes jsonb)
returns table (kid_id uuid, organization_id uuid, username text)
language plpgsql security definer set search_path = ''
as $$
#variable_conflict use_column
declare v_kid public.kids%rowtype;
begin
  if p_parent is null or exists (select 1 from public.kids where user_id = p_parent) then raise exception 'not_allowed'; end if;
  select k.* into v_kid from public.kid_approvals a join public.kids k on k.id = a.kid_id
  where a.code = upper(btrim(p_code)) and a.expires_at > now() and k.status in ('pending', 'active')
    and not exists (select 1 from public.guardians g where g.kid_id = k.id) for update of k;
  if v_kid.id is null then raise exception 'invalid_approval_code'; end if;
  if (select count(*) from public.guardians g join public.kids k on k.id = g.kid_id
      where g.user_id = p_parent and k.status <> 'archived') >= 6 then
    raise exception 'too_many_kids_for_parent';
  end if;
  delete from public.kid_approvals where kid_approvals.kid_id = v_kid.id;
  -- accounts started under the old rules were still locked: open them now
  update public.kids set status = 'active', confirmed_at = coalesce(confirmed_at, now()), created_by = p_parent
  where id = v_kid.id and status = 'pending' and organization_id = app.home_org(true);
  insert into public.guardians (organization_id, kid_id, user_id) values (v_kid.organization_id, v_kid.id, p_parent);
  insert into public.consents (organization_id, kid_id, guardian_user_id, method, policy_version, scopes, recorded_by)
  values (v_kid.organization_id, v_kid.id, p_parent, 'online', p_policy_version, coalesce(p_scopes, '{}'::jsonb), p_parent);
  insert into public.memberships (organization_id, user_id, role) values (v_kid.organization_id, p_parent, 'parent') on conflict do nothing;
  perform app.audit(v_kid.organization_id, p_parent, 'kid.grown_up_added', 'kid', v_kid.id::text, '{}'::jsonb);
  return query select v_kid.id, v_kid.organization_id, v_kid.username;
end;
$$;

-- ---------------------------------------------------------------------------
-- Deleting. Each returns the stored files for the server to remove. If a club
-- holds a Talk to Someone record about the child, that record and the name on
-- it stay with the club (a parent or child cannot erase a safeguarding
-- record); everything else goes and the account closes.
-- ---------------------------------------------------------------------------
create function app.erase_kid(p_kid uuid) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare v_files jsonb; v_user uuid; r record;
begin
  select coalesce(jsonb_agg(f), '[]'::jsonb) into v_files from (
    select 'kid-uploads' as bucket, path from public.kid_uploads where kid_id = p_kid
    union all select 'verse-recordings', path from public.verse_recordings where kid_id = p_kid) f;
  select user_id into v_user from public.kids where id = p_kid;
  if exists (select 1 from public.concerns where kid_id = p_kid) then
    for r in select distinct c.conrelid::regclass as t from pg_catalog.pg_constraint c
             where c.contype = 'f' and c.confrelid = 'public.kids'::regclass and c.conrelid <> 'public.concerns'::regclass loop
      execute format('delete from %s where kid_id = $1', r.t) using p_kid;
    end loop;
    update public.kids set status = 'archived', user_id = null, avatar = default, class_id = null, deleted_at = now() where id = p_kid;
  else
    delete from public.kids where id = p_kid;
  end if;
  delete from auth.users where id = v_user;
  return v_files;
end;
$$;

create function public.svc_delete_kid(p_kid uuid, p_actor uuid) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare k public.kids%rowtype; v_by text; v jsonb;
begin
  select * into k from public.kids where id = p_kid and deleted_at is null for update;
  if k.id is null or p_actor is null then raise exception 'not_allowed'; end if;
  v_by := case
    when k.user_id = p_actor then 'child'
    when exists (select 1 from public.guardians g where g.kid_id = k.id and g.user_id = p_actor) then 'parent'
    when exists (select 1 from public.memberships m where m.organization_id = k.organization_id and m.user_id = p_actor and m.role = 'org_admin' and m.status = 'active') then 'club' end;
  if v_by is null then raise exception 'not_allowed'; end if;
  v := app.erase_kid(k.id);
  perform app.audit(k.organization_id, case when v_by = 'child' then null else p_actor end, 'kid.deleted', 'kid', k.id::text, jsonb_build_object('by', v_by));
  return v;
end;
$$;

create function public.svc_delete_adult(p_user uuid) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if exists (select 1 from public.kids where user_id = p_user) then raise exception 'not_allowed'; end if;
  if exists (
    select 1 from public.memberships m where m.user_id = p_user and m.role = 'org_admin' and m.status = 'active'
      and not exists (select 1 from public.memberships o where o.organization_id = m.organization_id and o.role = 'org_admin' and o.status = 'active' and o.user_id <> p_user)
  ) then raise exception 'only_admin'; end if;
  perform app.audit(null, null, 'account.deleted', 'user', null, '{}'::jsonb);
  delete from auth.users where id = p_user;
end;
$$;

create function public.svc_delete_club(p_org uuid, p_actor uuid) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare v_files jsonb; v_users uuid[]; v_slug text;
begin
  if not exists (select 1 from public.memberships m join public.organizations o on o.id = m.organization_id
    where m.organization_id = p_org and m.user_id = p_actor and m.role = 'org_admin' and m.status = 'active' and o.kind <> 'home') then
    raise exception 'not_allowed';
  end if;
  if exists (select 1 from public.concerns where organization_id = p_org and status <> 'resolved') then raise exception 'open_concerns'; end if;
  select coalesce(jsonb_agg(f), '[]'::jsonb) into v_files from (
    select 'kid-uploads' as bucket, path from public.kid_uploads where organization_id = p_org
    union all select 'verse-recordings', path from public.verse_recordings where organization_id = p_org
    union all select 'club-media', path from public.media_items where organization_id = p_org
    union all select 'branding', logo_path from public.org_branding where organization_id = p_org and logo_path is not null) f;
  select array_agg(user_id) into v_users from public.kids where organization_id = p_org and user_id is not null;
  select slug into v_slug from public.organizations where id = p_org;
  delete from public.organizations where id = p_org;
  delete from auth.users where id = any (v_users);
  perform app.audit(null, p_actor, 'organization.deleted', 'organization', p_org::text, jsonb_build_object('slug', v_slug));
  return v_files;
end;
$$;

-- ---------------------------------------------------------------------------
-- Nothing is kept longer than it is useful. Runs every night.
-- ---------------------------------------------------------------------------
create function app.clear_old_data(p_now timestamptz default now()) returns integer
language plpgsql security definer set search_path = ''
as $$
declare r record; n integer := 0;
begin
  delete from public.kid_login_attempts where at < p_now - interval '30 days';
  delete from public.signup_attempts where at < p_now - interval '2 days';
  delete from public.kid_approvals a using public.kids k where k.id = a.kid_id and a.expires_at < p_now and k.status <> 'pending';
  delete from public.notifications where created_at < p_now - interval '180 days';
  for r in
    select k.id from public.kids k
    left join public.kid_stats s on s.kid_id = k.id
    left join auth.users u on u.id = k.user_id
    where k.deleted_at is null and (
      -- a club never let them in
      (k.status = 'pending' and (k.signup_band is not null or k.organization_id = app.home_org(true)) and k.created_at < p_now - interval '30 days')
      -- a child on their own who has not been back for a year
      or (k.signup_band is not null and k.organization_id = app.home_org(true) and k.status = 'active'
          and not exists (select 1 from public.guardians g where g.kid_id = k.id)
          and greatest(k.created_at, s.last_active_day::timestamptz, u.last_sign_in_at) < p_now - interval '12 months'))
  loop
    perform app.erase_kid(r.id);
    n := n + 1;
  end loop;
  return n;
end;
$$;
select cron.schedule('champzz-clear-old-data', '40 2 * * *', 'select app.clear_old_data()');

-- ---------------------------------------------------------------------------
-- grants: server-only functions stay server-only
-- ---------------------------------------------------------------------------
do $$
declare f text;
begin
  foreach f in array array[
    'app.code_hash(text)', 'app.needs_grown_up(uuid)', 'app.guard_own_words()', 'app.erase_kid(uuid)', 'app.clear_old_data(timestamptz)',
    'public.admit_kid(uuid, text, text, text)', 'public.my_account()', 'public.my_grown_up_code()'] loop
    execute format('revoke execute on function %s from public, anon, authenticated', f);
  end loop;
  foreach f in array array[
    'public.svc_issue_recovery_code(uuid)', 'public.svc_use_recovery_code(uuid, text, text)', 'public.svc_user_by_email(text)',
    'public.svc_kid_user_by_username(text)', 'public.svc_kid_new_pin(uuid, text)', 'public.svc_open_kid_account(text, text, text, text)',
    'public.svc_delete_kid(uuid, uuid)', 'public.svc_delete_adult(uuid)', 'public.svc_delete_club(uuid, uuid)'] loop
    execute format('revoke execute on function %s from public, anon, authenticated', f);
    execute format('grant execute on function %s to service_role', f);
  end loop;
end;
$$;
grant execute on function public.admit_kid(uuid, text, text, text), public.my_account(), public.my_grown_up_code() to authenticated;
