-- The live classroom, and the thing a club builds together.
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
declare a uuid; b uuid; h uuid; c uuid; d uuid; k text;
begin
  insert into public.organizations (slug, name, kind, status, faith_mode) values ('lc-a', 'LC A', 'church', 'active', true) returning id into a;
  insert into public.organizations (slug, name, kind, status, faith_mode) values ('lc-b', 'LC B', 'church', 'active', true) returning id into b;
  select id into h from public.organizations where slug = 'champzz-home';
  insert into public.classes (organization_id, name) values (a, 'Blue') returning id into c;
  insert into public.classes (organization_id, name) values (a, 'Red') returning id into d;
  insert into tests.v values ('a', a), ('b', b), ('h', h), ('blue', c), ('red', d);
  foreach k in array array['teacher', 'bteacher', 'mum', 'u_ada', 'u_ben', 'u_new', 'u_red', 'u_home', 'u_young'] loop insert into tests.v values (k, tests.make_user()); end loop;
  insert into public.memberships (organization_id, user_id, role) values (a, tests.id('teacher'), 'teacher'), (b, tests.id('bteacher'), 'teacher');
  insert into tests.v select x, gen_random_uuid() from unnest(array['ada', 'ben', 'new', 'red_kid', 'home_kid', 'young']) x;
  insert into public.kids (id, organization_id, class_id, first_name, last_initial, username, status, user_id, signup_band, confirmed_at, created_at) values
    (tests.id('ada'), a, c, 'Ada', 'O', 'happy-lion-21', 'active', tests.id('u_ada'), null, now(), now() - interval '3 days'),
    (tests.id('ben'), a, c, 'Ben', 'T', 'happy-lion-22', 'active', tests.id('u_ben'), null, now(), now() - interval '2 days'),
    (tests.id('new'), a, c, 'Newkid', null, 'happy-lion-23', 'active', tests.id('u_new'), null, null, now()),
    (tests.id('red_kid'), a, d, 'Ruby', null, 'happy-lion-24', 'active', tests.id('u_red'), null, now(), now()),
    (tests.id('home_kid'), h, null, 'Homer', null, 'happy-lion-25', 'active', tests.id('u_home'), null, now(), now()),
    (tests.id('young'), a, d, 'Young', null, 'happy-lion-26', 'active', tests.id('u_young'), 'under_13', null, now());
end $$;

-- ---------- who a child sees ----------
select tests.act_as(tests.id('u_ada'));
select is(jsonb_array_length(public.my_class_room() -> 'kids'), 2, 'two classmates, counting me');
select is((select string_agg(x ->> 'name', ',' order by (x ->> 'n')::int) from jsonb_array_elements(public.my_class_room() -> 'kids') x), 'Ada,Ben', 'my class, by first name, always in the same seats');
select is((select array_agg(k order by k) from jsonb_object_keys(public.my_class_room() -> 'kids' -> 0) k), array['act', 'avatar', 'here', 'me', 'n', 'name'], 'no id, username, surname or anything else');
select is(public.my_class_room() ->> 'open', 'false', 'the room starts shut');
select is((select count(*)::int from jsonb_array_elements(public.my_class_room(true, 'wave') -> 'kids') x where (x ->> 'here')::boolean), 0, 'and nobody is in it');
select throws_ok('select * from public.class_presence', '42501', null, 'no reading the table');
select throws_ok('select * from public.class_rooms', '42501', null, 'nor the rooms');
select throws_ok(format('select public.open_class_room(%L)', tests.id('blue')), 'P0001', 'not_allowed', 'a child cannot open it');
select throws_ok(format('select public.class_room_say(%L, %L)', tests.id('blue'), 'hi'), 'P0001', 'not_allowed', 'or write on the board');
select throws_ok(format('select public.class_room_for_staff(%L)', tests.id('red')), 'P0001', 'not_allowed', 'or look into another class');
select tests.reset(); select tests.act_as(tests.id('u_new'));
select is(public.my_class_room() -> 'kids', '[]'::jsonb, 'a child no teacher has met sees no names');
select is(public.my_class_room() ->> 'waiting', 'true', 'and is told to wait');
select tests.reset(); select tests.act_as(tests.id('u_home'));
select ok(public.my_class_room() is null, 'children at home are strangers to each other, so there is no class');
select tests.reset(); select tests.act_as(tests.id('mum'));
select ok(public.my_class_room() is null, 'and none for a grown-up');

-- ---------- the live class ----------
select tests.reset(); select tests.act_as(tests.id('bteacher'));
select throws_ok(format('select public.open_class_room(%L)', tests.id('blue')), 'P0001', 'not_allowed', 'another club cannot open it');
select throws_ok(format('select public.class_room_for_staff(%L)', tests.id('blue')), 'P0001', 'not_allowed', 'or see who is in it');
select tests.reset(); select tests.act_as(tests.id('teacher'));
select lives_ok(format('select public.open_class_room(%L)', tests.id('blue')), 'the teacher opens the room');
select lives_ok(format('select public.class_room_say(%L, %L)', tests.id('blue'), '  God is love  '), 'and writes on the board');
select tests.reset();
select is((select count(*)::int from public.notifications where title = 'Your classroom is open'), 2, 'the two children in the class hear about it');
select tests.act_as(tests.id('u_ada'));
select is(public.my_class_room() ->> 'board', 'God is love', 'the board can be read');
select is(public.my_class_room(true, 'hand') -> 'kids' -> 0 ->> 'act', 'hand', 'a hand goes up');
select is(public.my_class_room(true) -> 'kids' -> 0 ->> 'act', 'hand', 'and stays up');
select throws_ok($$select public.my_class_room(true, 'you smell')$$, 'P0001', 'bad_act', 'there is no way to say anything');
select tests.reset(); select tests.act_as(tests.id('u_ben'));
select is(public.my_class_room(true) -> 'kids' -> 0 ->> 'act', 'hand', 'a classmate sees it');
select tests.reset(); select tests.act_as(tests.id('u_red'));
select is(public.my_class_room() ->> 'open', 'false', 'the class next door does not');
select tests.reset(); select tests.act_as(tests.id('teacher'));
select is((select count(*)::int from jsonb_array_elements(public.class_room_for_staff(tests.id('blue')) -> 'kids') x where (x ->> 'here')::boolean), 2, 'the teacher sees both');
select lives_ok(format('select public.class_room_say(%L, null, %L)', tests.id('blue'), 'hands'), 'hands down');
select is(public.class_room_for_staff(tests.id('blue')) -> 'kids' -> 0 ->> 'act', null, 'they are down');
select lives_ok(format('select public.class_room_say(%L, null, %L)', tests.id('blue'), 'cheer'), 'a cheer for everyone');
select is(public.class_room_for_staff(tests.id('blue')) ->> 'board', 'God is love', 'the board stays as it was');
select tests.reset();
update public.class_presence set seen_at = now() - interval '5 minutes' where kid_id = tests.id('ben');
select tests.act_as(tests.id('u_ada'));
select is(public.my_class_room() ->> 'signal', 'cheer', 'children hear the cheer');
select is(public.my_class_room() -> 'kids' -> 1 ->> 'here', 'false', 'someone who left is not shown as here');
select tests.reset(); select tests.act_as(tests.id('teacher'));
select lives_ok(format('select public.close_class_room(%L)', tests.id('blue')), 'home time');
select is(public.class_room_for_staff(tests.id('blue')) ->> 'open', 'false', 'shut');
select tests.reset();
select is((select count(*)::int from public.class_presence), 0, 'and who was there is forgotten');
insert into public.class_rooms (class_id, organization_id, opened_at, closes_at) values (tests.id('red'), tests.id('a'), now() - interval '3 hours', now() - interval '1 hour');
select tests.act_as(tests.id('u_red'));
select is(public.my_class_room() ->> 'open', 'false', 'a forgotten room shuts itself');
select tests.reset(); select tests.act_as(tests.id('teacher'));
select lives_ok(format('select public.open_class_room(%L)', tests.id('blue')), 'opened again straight away');
select tests.reset();
select is((select count(*)::int from public.notifications where title = 'Your classroom is open'), 2, 'without telling everyone twice');

-- ---------- building together ----------
select tests.act_as(tests.id('u_ada'));
select is(public.town_build() ->> 'planks', '0', 'nothing built yet');
select is((public.town_build() ->> 'goal')::int, 60, 'the goal fits the club: five children');
select is(public.town_build(true) ->> 'planks', '1', 'one plank');
select is(public.town_build(true) ->> 'planks', '2', 'two');
select is(public.town_build(true) ->> 'planks', '3', 'three');
select is(public.town_build(true) ->> 'planks', '3', 'then come back tomorrow');
select is(public.town_build() ->> 'mine', '3', 'my three are remembered');
select throws_ok('update public.town_builds set planks = 999', '42501', null, 'no way round it');
select tests.reset(); select tests.act_as(tests.id('u_ben'));
select is(public.town_build(true) ->> 'planks', '4', 'a friend adds to the same one');
select tests.reset(); select tests.act_as(tests.id('u_young'));
select is(public.town_build(true) ->> 'later', 'true', 'a young child with nobody''s yes is told later');
select is(public.town_build() ->> 'planks', '4', 'and nothing is written down');
select tests.reset(); select tests.act_as(tests.id('u_home'));
select is(public.town_build() ->> 'planks', '0', 'other clubs build their own');
select tests.reset(); select tests.act_as(tests.id('teacher'));
select throws_ok('select public.town_build(true)', 'P0001', 'not_allowed', 'grown-ups do not');
select tests.reset();
update public.town_builds set planks = 59 where organization_id = tests.id('a');
select tests.act_as(tests.id('u_red'));
select is(public.town_build(true) ->> 'done', 'true', 'the last plank finishes it');
select is(public.town_build(true) ->> 'planks', '60', 'and no more are needed');
select tests.reset();
update public.town_builds set done_at = now() - interval '2 days' where organization_id = tests.id('a');
select tests.act_as(tests.id('u_red'));
select is(public.town_build() ->> 'project', '1', 'a new project begins');
select tests.reset();
select lives_ok(format('delete from public.kids where id = %L', tests.id('ada')), 'a deleted account');
select is((select count(*)::int from public.town_helps where kid_id = tests.id('ada')), 0, 'leaves nothing behind');

select * from finish();
rollback;
