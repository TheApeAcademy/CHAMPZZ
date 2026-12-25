-- Kids open their own accounts, recovery codes, two-step sign-in, deletion and clearing old data.
begin;
create extension if not exists pgtap with schema extensions;
select no_plan();

create schema tests;
create function tests.make_user(p_kind text default 'adult') returns uuid language plpgsql as $$
declare v uuid := gen_random_uuid();
begin
  insert into auth.users (id, instance_id, aud, role, email, raw_app_meta_data, raw_user_meta_data, email_confirmed_at)
  values (v, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', v || '@t.local', jsonb_build_object('kind', p_kind), '{}'::jsonb, now());
  return v;
end $$;
create function tests.act_as(p_user uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p_user, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
end $$;
create function tests.reset() returns void language plpgsql as $$
begin execute 'reset role'; perform set_config('request.jwt.claims', '', true); end $$;
create table tests.v (k text primary key, id uuid);
grant usage on schema tests to authenticated, anon;
grant select on tests.v to authenticated, anon;
create function tests.id(p text) returns uuid language sql stable as $$ select id from tests.v where k = p $$;
grant execute on function tests.id(text) to authenticated, anon;


create function tests.keep(p_k text, p_id uuid) returns void language sql as $$ insert into tests.v values (p_k, p_id) $$;
-- what the server does after the database makes the row
create function tests.open(p_k text, p_band text, p_code text, p_ip text default '1.1.1.1') returns text language plpgsql as $$
declare r record; u uuid := tests.make_user('kid');
begin
  select * into r from public.svc_open_kid_account(p_band, '1-2-3-4', p_code, p_ip);
  update public.kids set user_id = u where id = r.kid_id;
  insert into tests.v values (p_k, r.kid_id), ('u_' || p_k, u);
  return r.status::text;
end $$;

do $$
declare a uuid; c text;
begin
  insert into public.organizations (slug, name, kind, status, faith_mode) values ('od-a', 'OD A', 'church', 'active', true) returning id into a;
  insert into tests.v values ('a', a), ('admin', tests.make_user()), ('admin2', tests.make_user()), ('teacher', tests.make_user()), ('mum', tests.make_user()), ('other', tests.make_user());
  insert into public.memberships (organization_id, user_id, role) values (a, tests.id('admin'), 'org_admin'), (a, tests.id('teacher'), 'teacher');
  insert into public.join_codes (organization_id, code) values (a, 'ABCD-2345');
end $$;

-- ---------- opening an account ----------
select throws_ok($$select public.svc_open_kid_account('under_13', '1-2-3-4', null, 'x')$$, 'P0001', 'grown_up_first', 'a young child on their own is a guest, with no account');
select is(tests.open('tobi', '13_17', ''), 'active', 'a teenager''s own account opens at once');
-- an account from before the rule: still held back until a grown-up joins
select is(tests.open('ada', '13_17', null), 'active', 'a second one'); update public.kids set signup_band = 'under_13' where id = tests.id('ada');
select is((select organization_id from public.kids where id = tests.id('ada')), app.home_org(true), 'at home, with no club');
select ok((select first_name || '' = initcap(replace(regexp_replace(username, '-[0-9]+$', ''), '-', ' ')) from public.kids where id = tests.id('ada')), 'the name is made up from the username');
select throws_ok($$select public.svc_open_kid_account('9', '1-2-3-4', null, 'x')$$, 'P0001', 'bad_age', 'only the two bands');
select throws_ok($$select public.svc_open_kid_account('13_17', '1-2-3', null, 'x')$$, 'P0001', 'bad_pin', 'four pictures');
select throws_ok($$select public.svc_open_kid_account('under_13', '1-2-3-4', 'NOPE-2345', 'x')$$, 'P0001', 'invalid_join_code', 'a wrong club code is refused');
insert into public.signup_attempts (ip, kind) select '9.9.9.9', 'kid' from generate_series(1, 60);
select throws_ok($$select public.svc_open_kid_account('13_17', '1-2-3-4', null, '9.9.9.9')$$, 'P0001', 'too_many_signups', 'a flood from one place stops');

-- ---------- own words wait for a grown-up ----------
select tests.act_as(tests.id('u_ada'));
select is((select needs_grown_up from public.my_account()), true, 'a young child on their own is told so');
select throws_ok(format($$insert into public.journal_entries (organization_id, kid_id, kind, body) values (%L, %L, 'prayer', 'My name is')$$, app.my_kid_org(), tests.id('ada')), 'P0001', 'needs_grown_up', 'no journal yet');
select throws_ok(format($$insert into public.bible_marks (organization_id, kid_id, book, chapter, verse, note) values (%L, %L, 1, 1, 1, 'hi')$$, app.my_kid_org(), tests.id('ada')), 'P0001', 'needs_grown_up', 'no notes yet');
select lives_ok(format($$insert into public.bible_marks (organization_id, kid_id, book, chapter, verse, color) values (%L, %L, 1, 1, 1, 'gold')$$, app.my_kid_org(), tests.id('ada')), 'but highlights are fine');
select tests.reset(); select tests.act_as(tests.id('u_tobi'));
select lives_ok(format($$insert into public.journal_entries (organization_id, kid_id, kind, body) values (%L, %L, 'prayer', 'Today')$$, app.my_kid_org(), tests.id('tobi')), 'a teenager can write');

-- ---------- adding a grown-up ----------
select tests.reset(); select tests.act_as(tests.id('u_ada'));
create temp table code as select public.my_grown_up_code() as c;
select tests.reset();
select throws_ok(format('select * from app.approve_kid_signup(%L, %L, true, ''t'', null)', tests.id('u_tobi'), (select c from code)), 'P0001', 'not_allowed', 'a child cannot be the grown-up');
select is((select username from app.approve_kid_signup(tests.id('mum'), (select c from code), true, 't', null)), (select username from public.kids where id = tests.id('ada')), 'the code links them');
select throws_ok(format('select * from app.approve_kid_signup(%L, %L, true, ''t'', null)', tests.id('other'), (select c from code)), 'P0001', 'invalid_approval_code', 'once');
select tests.act_as(tests.id('u_ada'));
select throws_ok('select public.my_grown_up_code()', 'P0001', 'not_allowed', 'and no second grown-up can be added this way');
select lives_ok(format($$insert into public.journal_entries (organization_id, kid_id, kind, body) values (%L, %L, 'prayer', 'Now I can')$$, app.my_kid_org(), tests.id('ada')), 'now the journal opens');
select tests.reset(); select tests.act_as(tests.id('mum'));
select lives_ok(format('select public.reset_kid_pin(%L, ''4-3-2-1'')', tests.id('ada')), 'a parent can set new pictures');
select tests.reset(); select tests.act_as(tests.id('other'));
select throws_ok(format('select public.reset_kid_pin(%L, ''4-3-2-1'')', tests.id('ada')), 'P0001', 'not_allowed', 'nobody else can');
select tests.reset();

-- ---------- joining a club waits for the leader ----------
select is(tests.open('kemi', 'under_13', 'abcd-2345'), 'pending', 'a club code means waiting');
select is((select result from app.kid_verify_pin('od-a', (select username from public.kids where id = tests.id('kemi')), '1-2-3-4', 'z')), 'invalid', 'and no way in until then');
select tests.act_as(tests.id('other'));
select throws_ok(format('select public.admit_kid(%L, ''Kemi'', ''B'', ''t'')', tests.id('kemi')), 'P0001', 'not_allowed', 'a stranger cannot let them in');
select tests.reset(); select tests.act_as(tests.id('teacher'));
select lives_ok(format('select public.admit_kid(%L, ''Kemi'', ''b'', ''t'')', tests.id('kemi')), 'the teacher can');
select tests.reset();
select is((select first_name || last_initial || status from public.kids where id = tests.id('kemi')), 'KemiBactive', 'with their real first name');
select is((select method from public.consents where kid_id = tests.id('kemi')), 'paper', 'and consent on record');

-- ---------- recovery codes ----------
create temp table rc as select public.svc_issue_recovery_code(tests.id('other')) as c;
select matches((select c from rc), '^[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$', 'easy to copy down');
select ok((select code_hash <> c from public.recovery_codes, rc where user_id = tests.id('other')), 'stored scrambled');
select is(public.svc_use_recovery_code(tests.id('mum'), (select c from rc), 'r'), 'no', 'not somebody else''s');
select is(public.svc_use_recovery_code(tests.id('other'), lower(replace((select c from rc), '-', ' ')), 'r'), 'ok', 'works however it is typed');
select is(public.svc_use_recovery_code(tests.id('other'), (select c from rc), 'r'), 'no', 'once');
select public.svc_use_recovery_code(null, 'x', 'q') from generate_series(1, 10);
select is(public.svc_use_recovery_code(null, 'x', 'q'), 'limited', 'guessing is stopped');
select lives_ok(format('select public.svc_kid_new_pin(%L, ''5-5-5-5'')', tests.id('u_tobi')), 'a kid sets new pictures');
select is((select result from app.kid_verify_pin('champzz-home', (select username from public.kids where id = tests.id('tobi')), '5-5-5-5', 'z')), 'ok', 'and they work');

-- ---------- two-step ----------
select tests.act_as(tests.id('admin'));
select is(app.has_org_role(tests.id('a'), '{org_admin}'), true, 'a password is enough before two-step is set up');
select tests.reset();
insert into auth.mfa_factors (id, user_id, factor_type, status, created_at, updated_at, secret) values (gen_random_uuid(), tests.id('admin'), 'totp', 'verified', now(), now(), 'x');
insert into public.platform_admins (user_id) values (tests.id('other'));
select tests.act_as(tests.id('admin'));
select is(app.has_org_role(tests.id('a'), '{org_admin}'), false, 'not after');
select set_config('request.jwt.claims', (current_setting('request.jwt.claims')::jsonb || '{"aal": "aal2"}')::text, true);
select is(app.has_org_role(tests.id('a'), '{org_admin}'), true, 'the second step opens it');
select tests.reset(); select tests.act_as(tests.id('other'));
select is(app.is_platform_admin(), false, 'a platform admin always needs the second step');
select tests.reset(); delete from public.platform_admins where user_id = tests.id('other');

-- ---------- deleting ----------
select throws_ok(format('select public.svc_delete_kid(%L, %L)', tests.id('ada'), tests.id('other')), 'P0001', 'not_allowed', 'a stranger cannot delete a child');
select throws_ok(format('select public.svc_delete_kid(%L, %L)', tests.id('kemi'), tests.id('teacher')), 'P0001', 'not_allowed', 'nor a teacher');
insert into public.kid_uploads (organization_id, kid_id, path) values (tests.id('a'), tests.id('kemi'), 'p/one.webp');
insert into public.concerns (organization_id, kid_id, body) values (tests.id('a'), tests.id('kemi'), 'I am worried');
select is(public.svc_delete_kid(tests.id('kemi'), tests.id('admin')) -> 0 ->> 'path', 'p/one.webp', 'the server learns which files to remove');
select is((select count(*)::int from public.concerns where kid_id = tests.id('kemi')), 1, 'a safeguarding record stays with the club');
select is((select count(*)::int from public.kid_uploads where kid_id = tests.id('kemi')) + (select count(*)::int from public.kid_credentials where kid_id = tests.id('kemi')), 0, 'everything else is gone');
select is((select count(*)::int from auth.users where id = tests.id('u_kemi')), 0, 'and they cannot sign in');
select lives_ok(format('select public.svc_delete_kid(%L, %L)', tests.id('ada'), tests.id('mum')), 'a parent can delete their child''s account');
select is((select count(*)::int from public.kids where id = tests.id('ada')), 0, 'all of it');
select lives_ok(format('select public.svc_delete_kid(%L, %L)', tests.id('tobi'), tests.id('u_tobi')), 'a kid can delete their own');
select throws_ok(format('select public.svc_delete_adult(%L)', tests.id('admin')), 'P0001', 'only_admin', 'the only leader hands over or closes the club first');
select throws_ok(format('select public.svc_delete_club(%L, %L)', tests.id('a'), tests.id('admin')), 'P0001', 'open_concerns', 'a club with an open concern cannot vanish');
update public.concerns set status = 'resolved' where organization_id = tests.id('a');
select throws_ok(format('select public.svc_delete_club(%L, %L)', tests.id('a'), tests.id('teacher')), 'P0001', 'not_allowed', 'a teacher cannot close a club');
select throws_ok(format('select public.svc_delete_club(%L, %L)', app.home_org(true), tests.id('mum')), 'P0001', 'not_allowed', 'nobody can close Champzz at home');
select lives_ok(format('select public.svc_delete_club(%L, %L)', tests.id('a'), tests.id('admin')), 'the leader can');
select is((select count(*)::int from public.organizations where id = tests.id('a')), 0, 'the club is gone');
select lives_ok(format('select public.svc_delete_adult(%L)', tests.id('admin')), 'then their own account');

-- ---------- clearing old data ----------
select tests.open('old', '13_17', null); select tests.open('back', '13_17', null); select tests.open('looked', '13_17', null);
update public.kids set created_at = now() - interval '2 years' where id in (tests.id('old'), tests.id('back'), tests.id('looked'));
update auth.users set last_sign_in_at = now() - interval '5 days' where id = tests.id('u_back');
insert into public.guardians (organization_id, kid_id, user_id) values (app.home_org(true), tests.id('looked'), tests.id('mum'));
insert into public.kid_login_attempts (username, ip, success, at) values ('old-row-11', 'x', false, now() - interval '31 days');
select is(app.clear_old_data(), 1, 'one forgotten account is cleared');
select is((select count(*)::int from public.kids where id in (tests.id('back'), tests.id('looked'))), 2, 'accounts in use, or with a grown-up, stay');
select is((select count(*)::int from public.kid_login_attempts where username = 'old-row-11'), 0, 'old sign-in records go');

select * from finish();
rollback;
