-- Champ collection, earned by doing: earning rules, leader awards, sets, faith items, who can see what.
begin;
-- These tests cover the paid path; Champzz runs free by default (see 20261214000100).
update app.settings set payments_enabled = true;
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
grant usage on schema tests to authenticated;
grant select, insert on tests.v to authenticated;
create function tests.id(p text) returns uuid language sql stable as $$ select id from tests.v where k = p $$;
grant execute on function tests.id(text) to authenticated;

do $$
declare a uuid; b uuid; plan uuid;
begin
  select id into plan from public.plans where code = 'starter';
  insert into public.organizations (slug, name, kind, status, faith_mode) values ('cl-a', 'CL A', 'church', 'active', true) returning id into a;
  insert into public.organizations (slug, name, kind, status, faith_mode) values ('cl-b', 'CL B', 'club', 'active', false) returning id into b;
  insert into public.subscriptions (organization_id, plan_id, billing_interval, currency, current_period_start, current_period_end)
    values (a, plan, 'month', 'NGN', now(), now() + interval '30 days'), (b, plan, 'month', 'NGN', now(), now() + interval '30 days');
  insert into tests.v values ('a', a), ('b', b), ('teacher', tests.make_user()), ('teacher_b', tests.make_user()),
    ('parent', tests.make_user()), ('u_ada', tests.make_user('kid')), ('u_bo', tests.make_user('kid'));
  insert into public.memberships (organization_id, user_id, role) values (a, tests.id('teacher'), 'teacher'), (b, tests.id('teacher_b'), 'teacher');
  insert into public.kids (organization_id, user_id, first_name, username, confirmed_at) values
    (a, tests.id('u_ada'), 'Ada', 'brave-lion-71', now()), (b, tests.id('u_bo'), 'Bo', 'swift-fox-72', now());
  insert into tests.v select 'ada', id from public.kids where username = 'brave-lion-71';
  insert into tests.v select 'bo', id from public.kids where username = 'swift-fox-72';
  insert into public.guardians (organization_id, kid_id, user_id) values (a, tests.id('ada'), tests.id('parent'));
end $$;

create function tests.owns(p_kid uuid, p_code text) returns boolean language sql as $$
  select exists (select 1 from public.kid_collectibles where kid_id = p_kid and code = p_code) $$;
create function tests.has_badge(p_kid uuid, p_code text) returns boolean language sql as $$
  select exists (select 1 from public.kid_badges kb join public.badges b on b.id = kb.badge_id where kb.kid_id = p_kid and b.code = p_code) $$;

-- ---------- catalogue ----------
select is((select count(*)::int from public.collectibles where criteria is null or how_to is null), 0, 'every item says how to earn it');
select is((select array_agg(code order by code) from public.collectibles where awardable), array['bloom', 'heart'], 'only Bloom and Big Heart are leader awards');
select is((select array_agg(code) from public.collectibles where faith), array['echo'], 'Echo is the faith-only item');

-- ---------- earned by doing ----------
select app.record_activity(tests.id('ada'), current_date - 2);
select ok(tests.owns(tests.id('ada'), 'spark'), 'first visit earns Spark');
select is((select how from public.kid_collectibles where kid_id = tests.id('ada') and code = 'spark'), 'earned', 'recorded as earned');
select ok(not tests.owns(tests.id('ada'), 'sunny'), 'no Sunny before a 3 day streak');
select app.record_activity(tests.id('ada'), current_date - 1);
select app.record_activity(tests.id('ada'), current_date);
select ok(tests.owns(tests.id('ada'), 'sunny'), 'a 3 day Fire Streak earns Sunny');
select ok(not tests.owns(tests.id('ada'), 'champion'), 'points alone no longer unlock items');

select app.award_points(tests.id('ada'), 'attendance', 'd' || n) from generate_series(1, 3) n;
select ok(not tests.owns(tests.id('ada'), 'sprout'), 'three check-ins are not enough for Sprout');
select app.award_points(tests.id('ada'), 'attendance', 'd4');
select ok(tests.owns(tests.id('ada'), 'sprout'), 'the fourth check-in earns Sprout');

select app.award_points(tests.id('ada'), 'arena_play', 'g' || n) from generate_series(1, 6) n;
select app.award_points(tests.id('ada'), 'training_round', 't' || n) from generate_series(1, 4) n;
select ok(tests.owns(tests.id('ada'), 'kicker'), 'Arena and Training rounds add up to Kicker');

-- a whole quest earns Splash, which finishes the First Steps set
select ok(not tests.has_badge(tests.id('ada'), 'set_first_steps'), 'no set trophy yet');
insert into public.quest_progress (organization_id, kid_id, step_id)
  select tests.id('a'), tests.id('ada'), st.id from public.quest_steps st join public.quests q on q.id = st.quest_id
  where q.title = 'Brave like David' and q.organization_id is null;
select app.award_points(tests.id('ada'), 'quest_step', 'any-step');
select ok(tests.owns(tests.id('ada'), 'splash'), 'finishing a quest earns Splash');
select ok(tests.has_badge(tests.id('ada'), 'set_first_steps'), 'Spark, Sunny and Splash win the First Steps Set trophy');

-- ---------- faith item ----------
insert into public.verse_recordings (organization_id, kid_id, path) values (tests.id('a'), tests.id('ada'), 'a/ada/v1.webm');
select ok(not tests.owns(tests.id('ada'), 'echo'), 'recording alone is not enough');
select tests.act_as(tests.id('teacher'));
select public.mark_verse_heard((select id from public.verse_recordings where path = 'a/ada/v1.webm'));
select tests.reset();
select ok(tests.owns(tests.id('ada'), 'echo'), 'a leader hearing the memory verse earns Echo');

-- ---------- leader awards ----------
select tests.act_as(tests.id('teacher'));
select lives_ok($$select public.award_collectible(tests.id('ada'), 'bloom', 'Helped a new kid find the toilets')$$, 'a teacher awards Bloom');
select throws_ok($$select public.award_collectible(tests.id('ada'), 'bloom')$$, 'P0001', 'already_owned', 'each item is owned once');
select throws_ok($$select public.award_collectible(tests.id('ada'), 'champion')$$, 'P0001', 'not_awardable', 'earned items cannot be handed out');
select throws_ok($$select public.award_collectible(tests.id('bo'), 'bloom')$$, 'P0001', 'not_allowed', 'not to another club''s kid');
select tests.reset();
select is((select how || ':' || note from public.kid_collectibles where kid_id = tests.id('ada') and code = 'bloom'), 'award:Helped a new kid find the toilets', 'the award and its note are kept');
select ok(not tests.has_badge(tests.id('ada'), 'set_good_heart'), 'a faith club needs Echo, Bloom and Big Heart for Good Heart');
select tests.act_as(tests.id('teacher'));
select public.award_collectible(tests.id('ada'), 'heart');
select tests.reset();
select ok(tests.has_badge(tests.id('ada'), 'set_good_heart'), 'with all three the Good Heart Set is won');

select tests.act_as(tests.id('teacher_b'));
select public.award_collectible(tests.id('bo'), 'bloom');
select public.award_collectible(tests.id('bo'), 'heart');
select tests.reset();
select ok(tests.has_badge(tests.id('bo'), 'set_good_heart'), 'a non-faith club completes Good Heart without Echo');
insert into public.verse_recordings (organization_id, kid_id, path) values (tests.id('b'), tests.id('bo'), 'b/bo/v1.webm');
update public.verse_recordings set status = 'heard' where path = 'b/bo/v1.webm';
select ok(not tests.owns(tests.id('bo'), 'echo'), 'faith items never appear in a non-faith club');

select tests.act_as(tests.id('u_ada'));
select throws_ok($$select public.award_collectible(tests.id('ada'), 'heart')$$, 'P0001', 'not_allowed', 'kids cannot award themselves');
select throws_ok($$insert into public.kid_collectibles (organization_id, kid_id, code, how) values (tests.id('a'), tests.id('ada'), 'rocket', 'earned')$$, '42501', null, 'and cannot write their collection');
select ok((select count(*)::int from public.kid_collectibles) > 0, 'a kid sees their own collection');
select is((select count(*)::int from public.kid_collectibles where kid_id = tests.id('bo')), 0, 'but not another kid''s');
select tests.reset();

-- ---------- parents ----------
select tests.act_as(tests.id('parent'));
select ok(tests.owns(tests.id('ada'), 'bloom'), 'the parent sees their child''s collection');
select ok(jsonb_array_length(public.kid_report(tests.id('ada')) -> 'collectibles_week') >= 5, 'new items show in the weekly report');
select is((select count(*)::int from public.kid_collectibles where kid_id = tests.id('bo')), 0, 'and nobody else''s');
select tests.reset();

-- ---------- limits ----------
do $$
declare i int;
begin
  for i in 1..10 loop
    insert into public.kids (organization_id, user_id, first_name, username, confirmed_at)
    values (tests.id('a'), tests.make_user('kid'), 'K' || i, 'calm-owl-' || (10 + i), now());
  end loop;
  insert into tests.v values ('teacher2', tests.make_user());
  insert into public.memberships (organization_id, user_id, role) values (tests.id('a'), tests.id('teacher2'), 'teacher');
end $$;
-- a fresh teacher, so earlier awards in this file do not count
select tests.act_as(tests.id('teacher2'));
select public.award_collectible(id, 'bloom') from public.kids where username like 'calm-owl-%' and username <> 'calm-owl-20';
select lives_ok($$select public.award_collectible((select id from public.kids where username = 'calm-owl-20'), 'heart')$$, 'ten awards a day');
select throws_ok($$select public.award_collectible((select id from public.kids where username = 'calm-owl-20'), 'bloom')$$, 'P0001', 'award_limit_reached', 'then the daily limit stops more');
select tests.reset();

select * from finish();
rollback;
