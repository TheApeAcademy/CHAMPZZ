-- A kid's own town, and the adult who reads Talk to Someone.
begin;
create extension if not exists pgtap with schema extensions;
select * from no_plan();
create schema tests; grant usage on schema tests to public;
create table tests.v (k text primary key, id uuid);
create function tests.id(p text) returns uuid language sql stable security definer as $$ select id from tests.v where k = p $$;
create function tests.make_user() returns uuid language plpgsql as $$ declare u uuid := gen_random_uuid(); begin insert into auth.users (id, email, raw_user_meta_data) values (u, u || '@t.test', '{"full_name": "Aunty Grace"}'); return u; end $$;
create function tests.act_as(u uuid) returns void language plpgsql as $$ begin perform set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, true); perform set_config('role', 'authenticated', true); end $$;
create function tests.reset() returns void language plpgsql as $$ begin perform set_config('role', 'postgres', true); perform set_config('request.jwt.claims', '', true); end $$;
grant execute on all functions in schema tests to public;

do $$
declare a uuid; b uuid; c uuid; k text;
begin
  insert into public.organizations (slug, name, kind, status, faith_mode) values ('tl-a', 'TL A', 'church', 'active', true) returning id into a;
  insert into public.organizations (slug, name, kind, status, faith_mode) values ('tl-b', 'TL B', 'church', 'active', true) returning id into b;
  insert into public.classes (organization_id, name) values (a, 'Blue') returning id into c;
  insert into tests.v values ('a', a), ('b', b), ('c', c);
  foreach k in array array['admin', 'teacher', 'lead', 'badmin', 'u_ada', 'u_bola', 'u_young', 'mum'] loop insert into tests.v values (k, tests.make_user()); end loop;
  insert into public.memberships (organization_id, user_id, role) values (a, tests.id('admin'), 'org_admin'), (a, tests.id('teacher'), 'teacher'), (a, tests.id('lead'), 'teacher'), (b, tests.id('badmin'), 'org_admin');
  insert into tests.v values ('ada', gen_random_uuid()), ('bola', gen_random_uuid()), ('young', gen_random_uuid());
  insert into public.kids (id, organization_id, first_name, username, status, user_id, signup_band) values
    (tests.id('ada'), a, 'Ada', 'happy-lion-11', 'active', tests.id('u_ada'), null),
    (tests.id('bola'), b, 'Bola', 'happy-lion-12', 'active', tests.id('u_bola'), null),
    (tests.id('young'), a, 'Young', 'happy-lion-13', 'active', tests.id('u_young'), 'under_13');
  insert into public.kid_credentials (kid_id, organization_id, pin_hash) values (tests.id('ada'), a, extensions.crypt('1-2-3-4', extensions.gen_salt('bf', 4)));
  insert into public.guardians (organization_id, kid_id, user_id) values (a, tests.id('ada'), tests.id('mum'));
end $$;

-- ---------- the town ----------
select tests.act_as(tests.id('u_ada'));
select is(public.save_my_town('{"v": 1, "coins": 7}'), true, 'a kid keeps their town');
select is(public.save_my_town('{"v": 1, "coins": 9}'), true, 'again');
select is((select state ->> 'coins' from public.kid_towns), '9', 'the newest one stays');
select throws_ok('select public.save_my_town(''[1]'')', 'P0001', 'bad_town', 'only a town');
select throws_ok($$select public.save_my_town(jsonb_build_object('x', repeat('a', 17000)))$$, 'P0001', 'bad_town', 'and not a huge one');
select throws_ok('update public.kid_towns set state = ''{}''', '42501', null, 'no way round the function');
select tests.reset(); select tests.act_as(tests.id('u_bola'));
select is((select count(*)::int from public.kid_towns), 0, 'other kids cannot look inside');
select tests.reset(); select tests.act_as(tests.id('mum'));
select throws_ok('select public.save_my_town(''{}'')', 'P0001', 'not_allowed', 'a grown-up has no town');
select tests.reset(); select tests.act_as(tests.id('u_young'));
select is(public.save_my_town('{"v": 1}'), false, 'a young child with nobody''s yes keeps nothing on the server');
select tests.reset();
select is((select count(*)::int from public.kid_towns where kid_id = tests.id('young')), 0, 'nothing at all');
insert into public.consents (organization_id, kid_id, method, policy_version) values (tests.id('a'), tests.id('young'), 'paper', 't');
select tests.act_as(tests.id('u_young'));
select is(public.save_my_town('{"v": 1}'), true, 'after the yes it is kept');
select tests.reset();
select lives_ok(format('delete from public.kids where id = %L', tests.id('young')), 'the account goes');
select is((select count(*)::int from public.kid_towns where kid_id = tests.id('young')), 0, 'and the town goes with it');

-- ---------- who reads Talk to Someone ----------
select tests.act_as(tests.id('teacher'));
select throws_ok(format('select public.set_talk_lead(%L, %L)', tests.id('a'), tests.id('teacher')), 'P0001', 'not_allowed', 'a teacher cannot pick');
select tests.reset(); select tests.act_as(tests.id('badmin'));
select throws_ok(format('select public.set_talk_lead(%L, %L)', tests.id('a'), tests.id('badmin')), 'P0001', 'not_allowed', 'nor another club''s leader');
select tests.reset(); select tests.act_as(tests.id('admin'));
select is_empty(format('select * from public.my_talk_lead(%L)', tests.id('a')), 'nobody yet');
select throws_ok(format('select public.set_talk_lead(%L, %L)', tests.id('a'), tests.id('mum')), 'P0001', 'not_a_leader', 'it has to be someone on the team');
select lives_ok(format('select public.set_talk_lead(%L, %L)', tests.id('a'), tests.id('lead')), 'the leader picks');
select tests.reset(); select tests.act_as(tests.id('u_ada'));
select is((select full_name from public.my_talk_lead()), 'Aunty Grace', 'the child sees who will read it');
select lives_ok('select public.submit_concern(''I am worried'', false)', 'and writes');
select tests.reset(); select tests.act_as(tests.id('u_bola'));
select is_empty(format('select * from public.my_talk_lead(%L)', tests.id('a')), 'a child in another club sees nothing');
select tests.reset();
select is((select count(*)::int from public.notifications where recipient_id = tests.id('lead') and kind = 'concern_new'), 1, 'the named adult is told');
select is((select count(*)::int from public.notifications where recipient_id = tests.id('teacher') and kind = 'concern_new'), 0, 'a teacher of another class is not');
select tests.act_as(tests.id('lead'));
select is((select count(*)::int from public.staff_concerns(tests.id('a'))), 1, 'and can read it');
select tests.reset(); select tests.act_as(tests.id('teacher'));
select is((select count(*)::int from public.staff_concerns(tests.id('a'))), 0, 'the other teacher still cannot');
select tests.reset(); update public.memberships set status = 'removed' where user_id = tests.id('lead');
select tests.act_as(tests.id('lead'));
select is((select count(*)::int from public.staff_concerns(tests.id('a'))), 0, 'someone who leaves loses it at once');
select tests.reset(); select tests.act_as(tests.id('admin'));
select is_empty(format('select * from public.my_talk_lead(%L)', tests.id('a')), 'and the club is asked to pick again');

-- ---------- a busy Sunday on one Wi-Fi ----------
select tests.reset();
insert into public.kid_login_attempts (username, ip, success) select 'happy-lion-' || g, '5.5.5.5', false from generate_series(1, 60) g;
select isnt((select result from app.kid_verify_pin('tl-a', 'happy-lion-11', '1-1-1-1', '5.5.5.5')), 'rate_limited', 'sixty wrong taps do not lock out the church');
insert into public.kid_login_attempts (username, ip, success) select 'happy-lion-x', '5.5.5.5', false from generate_series(1, 100) g;
select is((select result from app.kid_verify_pin('tl-a', 'happy-lion-11', '1-1-1-1', '5.5.5.5')), 'rate_limited', 'a flood still stops');
select * from finish();
rollback;
