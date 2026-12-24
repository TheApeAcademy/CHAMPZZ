-- Bible marks and drafts are private; family updates respect the parent's choices; announcements reach the right class.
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

do $$
declare a uuid; b uuid; c1 uuid; c2 uuid; w uuid;
begin
  insert into public.organizations (slug, name, kind, status, faith_mode) values ('dl-a', 'DL A', 'church', 'active', true) returning id into a;
  insert into public.organizations (slug, name, kind, status, faith_mode) values ('dl-b', 'DL B', 'church', 'active', true) returning id into b;
  insert into public.classes (organization_id, name) values (a, 'Lions') returning id into c1;
  insert into public.classes (organization_id, name) values (a, 'Doves') returning id into c2;
  insert into tests.v values ('a', a), ('b', b), ('lions', c1), ('doves', c2), ('teacher', tests.make_user()), ('teacher_b', tests.make_user()),
    ('parent', tests.make_user()), ('quiet', tests.make_user()), ('u_ada', tests.make_user('kid')), ('u_bo', tests.make_user('kid')), ('u_cy', tests.make_user('kid'));
  insert into public.memberships (organization_id, user_id, role) values (a, tests.id('teacher'), 'teacher'), (b, tests.id('teacher_b'), 'teacher');
  insert into public.kids (organization_id, user_id, first_name, username, confirmed_at, class_id) values
    (a, tests.id('u_ada'), 'Ada', 'brave-lion-81', now(), c1), (a, tests.id('u_bo'), 'Bo', 'swift-fox-82', now(), c2), (b, tests.id('u_cy'), 'Cy', 'bold-hawk-83', now(), null);
  insert into tests.v select 'ada', id from public.kids where username = 'brave-lion-81';
  insert into tests.v select 'bo', id from public.kids where username = 'swift-fox-82';
  insert into tests.v select 'cy', id from public.kids where username = 'bold-hawk-83';
  insert into public.guardians (organization_id, kid_id, user_id) values (a, tests.id('ada'), tests.id('parent')), (a, tests.id('ada'), tests.id('quiet')), (a, tests.id('bo'), tests.id('parent'));
  insert into public.family_updates (user_id, reading, work, news) values (tests.id('quiet'), false, false, false);
end $$;

-- Bible marks: the child only
select tests.act_as(tests.id('u_ada'));
select lives_ok($$insert into public.bible_marks (organization_id, kid_id, book, chapter, verse, color, note) values (tests.id('a'), tests.id('ada'), 43, 3, 16, 'gold', 'He loves me')$$, 'a child can mark a verse');
select lives_ok($$insert into public.bible_places (organization_id, kid_id, book, chapter) values (tests.id('a'), tests.id('ada'), 43, 3)$$, 'and keep their place');
select throws_ok($$insert into public.bible_marks (organization_id, kid_id, book, chapter, verse, saved) values (tests.id('a'), tests.id('bo'), 1, 1, 1, true)$$, '42501', null, 'not in another child''s Bible');
select throws_ok($$insert into public.bible_marks (organization_id, kid_id, book, chapter, verse, saved) values (tests.id('b'), tests.id('ada'), 1, 1, 1, true)$$, '42501', null, 'not under another club');
select throws_ok($$insert into public.bible_marks (organization_id, kid_id, book, chapter, verse) values (tests.id('a'), tests.id('ada'), 1, 1, 1)$$, '23514', null, 'an empty mark is refused');
select is((select count(*)::int from public.bible_marks), 1, 'the child sees their mark');
select tests.reset(); select tests.act_as(tests.id('u_bo'));
select is((select count(*)::int from public.bible_marks), 0, 'another child sees nothing');
select tests.reset(); select tests.act_as(tests.id('parent'));
select is((select count(*)::int from public.bible_marks), 0, 'a parent cannot read Bible notes');
select is((select count(*)::int from public.bible_places), 0, 'or where the child is reading');
select tests.reset(); select tests.act_as(tests.id('teacher'));
select is((select count(*)::int from public.bible_marks), 0, 'a teacher cannot read Bible notes');
select tests.reset();
insert into public.platform_admins (user_id) values (tests.id('teacher_b'));
select tests.act_as(tests.id('teacher_b'));
select set_config('request.jwt.claims', (current_setting('request.jwt.claims')::jsonb || '{"aal": "aal2"}')::text, true);
select is((select count(*)::int from public.bible_marks), 0, 'not even the platform admin can read Bible notes');
select tests.reset(); delete from public.platform_admins where user_id = tests.id('teacher_b');

-- reading tells the family once a day, and only parents who want it
select tests.act_as(tests.id('u_ada'));
select public.mark_reading_day(d.id) from public.reading_plan_days d join public.reading_plans p on p.id = d.plan_id where p.title = 'The Christmas story' and d.day in (1, 2);
select tests.reset();
select is((select count(*)::int from public.notifications where kind = 'family_reading' and recipient_id = tests.id('parent')), 1, 'two readings in a day, one message');
select is((select body from public.notifications where kind = 'family_reading' and recipient_id = tests.id('parent')), 'Luke 1:26-38', 'it says what was read');
select is((select count(*)::int from public.notifications where recipient_id = tests.id('quiet')), 0, 'a parent who switched updates off hears nothing');

insert into public.reading_plans (organization_id, title) values (tests.id('b'), 'Only for B');
select tests.act_as(tests.id('parent'));
select is((select array_agg(d.reference order by d.day) from public.reading_progress r join public.reading_plan_days d on d.id = r.day_id where r.kid_id = tests.id('ada')), array['Luke 1:26-38', 'Matthew 1:18-25'], 'a parent sees which passages were read');
select is((select count(*)::int from public.reading_plans where title = 'Only for B'), 0, 'but not another club''s plans');
select tests.reset();

-- class work
select tests.act_as(tests.id('teacher'));
insert into public.assignments (organization_id, class_id, title, status) values (tests.id('a'), tests.id('lions'), 'Draw the ark', 'published');
select tests.reset();
insert into tests.v select 'work', id from public.assignments where title = 'Draw the ark';
select is((select count(*)::int from public.notifications where kind = 'family_work' and recipient_id = tests.id('parent')), 1, 'the parent hears about new work for their child in that class only');
select tests.act_as(tests.id('parent'));
select is((select count(*)::int from public.assignments), 1, 'a parent can see the work their child was given');
select throws_ok($$insert into public.work_drafts (organization_id, assignment_id, kid_id, body) values (tests.id('a'), tests.id('work'), tests.id('ada'), 'x')$$, '42501', null, 'a parent cannot write the draft');
select tests.reset(); select tests.act_as(tests.id('u_ada'));
select lives_ok($$insert into public.work_drafts (organization_id, assignment_id, kid_id, body) values (tests.id('a'), tests.id('work'), tests.id('ada'), 'Half done')$$, 'a child can save a draft');
select throws_ok($$select public.finish_work(tests.id('work'))$$, 'not_allowed', 'work is not finished before it is marked');
select tests.reset(); select tests.act_as(tests.id('teacher'));
select is((select count(*)::int from public.work_drafts), 0, 'a teacher cannot see a draft');
select tests.reset(); select tests.act_as(tests.id('u_ada'));
select public.submit_assignment(tests.id('work'), 'All done');
select is((select count(*)::int from public.work_drafts), 0, 'handing in clears the draft');
select tests.reset(); select tests.act_as(tests.id('teacher'));
select public.grade_submission((select id from public.submissions where assignment_id = tests.id('work')), 90, 'Lovely');
select tests.reset();
select is((select count(*)::int from public.notifications where kind = 'family_work' and recipient_id = tests.id('parent')), 3, 'given, handed in, marked: three updates');
select tests.act_as(tests.id('u_bo'));
select throws_ok($$select public.finish_work(tests.id('work'))$$, 'not_allowed', 'another child cannot finish it');
select tests.reset(); select tests.act_as(tests.id('u_ada'));
select lives_ok($$select public.finish_work(tests.id('work'))$$, 'the child finishes marked work');
select isnt((select completed_at from public.submissions where assignment_id = tests.id('work')), null, 'and it is completed');

-- announcements
select throws_ok($$insert into public.announcements (organization_id, title, body, created_by) values (tests.id('a'), 'Hi', 'Hi', tests.id('u_ada'))$$, '42501', null, 'a child cannot announce');
select tests.reset(); select tests.act_as(tests.id('parent'));
select throws_ok($$insert into public.announcements (organization_id, title, body, created_by) values (tests.id('a'), 'Hi', 'Hi', tests.id('parent'))$$, '42501', null, 'nor can a parent');
select tests.reset(); select tests.act_as(tests.id('teacher_b'));
select throws_ok($$insert into public.announcements (organization_id, title, body, created_by) values (tests.id('a'), 'Hi', 'Hi', tests.id('teacher_b'))$$, '42501', null, 'nor can another club''s teacher');
select tests.reset(); select tests.act_as(tests.id('teacher'));
select lives_ok($$insert into public.announcements (organization_id, class_id, title, body, created_by) values (tests.id('a'), tests.id('lions'), 'Bring a hat', 'We are going outside.', tests.id('teacher'))$$, 'a teacher can');
select lives_ok($$insert into public.announcements (organization_id, title, body, created_by) values (tests.id('a'), 'Picnic', 'Everyone is invited.', tests.id('teacher'))$$, 'to one class or the whole club');
select tests.reset(); select tests.act_as(tests.id('u_ada'));
select is((select count(*)::int from public.announcements), 2, 'the class sees both');
select tests.reset(); select tests.act_as(tests.id('u_bo'));
select is((select count(*)::int from public.announcements), 1, 'another class sees only the club one');
select tests.reset(); select tests.act_as(tests.id('u_cy'));
select is((select count(*)::int from public.announcements), 0, 'another club sees none');
select tests.reset();
select is((select count(*)::int from public.notifications where kind = 'family_news' and title = 'Picnic' and recipient_id = tests.id('parent')), 1, 'a parent of two hears once');
select is((select count(*)::int from public.notifications where kind = 'announcement' and recipient_id = tests.id('u_bo')), 1, 'each child hears what is for them');

-- one rest day keeps the streak
select app.record_activity(tests.id('cy'), current_date - 5);
select app.record_activity(tests.id('cy'), current_date - 3);
select is((select streak_current from public.kid_stats where kid_id = tests.id('cy')), 2, 'one missed day is a rest day');
select app.record_activity(tests.id('cy'), current_date);
select is((select streak_current from public.kid_stats where kid_id = tests.id('cy')), 1, 'two missed days start again');

-- family update choices are private
select tests.act_as(tests.id('parent'));
select is((select count(*)::int from public.family_updates), 0, 'another parent''s choices are hidden');
select throws_ok($$insert into public.family_updates (user_id) values (tests.id('teacher'))$$, '42501', null, 'and cannot be set for someone else');
select tests.reset();

select * from finish();
rollback;
