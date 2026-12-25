-- Structural guarantees: these fail the build if a future migration forgets
-- RLS, forgets organization_id, or quietly exposes a function or a write path.
begin;
-- These tests cover the paid path; Champzz runs free by default (see 20261214000100).
update app.settings set payments_enabled = true;
create extension if not exists pgtap with schema extensions;
select plan(9);

select is(
  (select array_agg(c.relname::text order by c.relname) from pg_class c
   join pg_namespace n on n.oid = c.relnamespace
   where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity),
  null,
  'every table in public has row level security enabled'
);

-- Global (non-tenant) tables. Anything else must carry organization_id.
select is(
  (select array_agg(t.table_name::text order by t.table_name) from information_schema.tables t
   where t.table_schema = 'public' and t.table_type = 'BASE TABLE'
     and t.table_name not in ('organizations', 'levels', 'platform_admins', 'profiles', 'currency_settings', 'plans', 'plan_prices',
                              'plan_features', 'billing_events', 'audit_log', 'kid_login_attempts', 'signup_attempts', 'collectibles', 'family_updates', 'recovery_codes')
     and not exists (select 1 from information_schema.columns c
                     where c.table_schema = 'public' and c.table_name = t.table_name and c.column_name = 'organization_id')),
  null,
  'every tenant table has organization_id'
);

-- The only tables a signed-in user may INSERT into directly. Adding one
-- means adding it here and to the isolation tests on purpose.
select is(
  (select array_agg(distinct tablename::text order by tablename::text) from pg_policies
   where schemaname = 'public' and cmd in ('INSERT', 'ALL') and 'authenticated' = any (roles)
     and tablename not in ('plans', 'plan_prices', 'plan_features', 'currency_settings')),
  array['announcements', 'arena_content', 'assignments', 'bible_marks', 'bible_places', 'class_teachers', 'classes', 'club_posts', 'events', 'family_updates', 'journal_entries', 'lessons', 'org_branding', 'quest_steps', 'question_packs', 'questions', 'quests', 'reading_plan_days', 'reading_plans', 'seasons', 'work_drafts'],
  'client insert policies exist only where intended (catalogue writes are platform-admin only)'
);

select is(
  (select array_agg(p.proname::text order by p.proname) from pg_proc p
   join pg_namespace n on n.oid = p.pronamespace
   where n.nspname in ('public', 'app') and has_function_privilege('anon', p.oid, 'execute')
     and n.nspname || '.' || p.proname not like 'app.%'),
  array['get_clubhouse', 'get_clubhouse_posts', 'list_clubs'],
  'anon can call exactly three public functions: the Clubhouse page, its published posts and the club directory'
);

select is(
  (select array_agg(p.proname::text order by p.proname) from pg_proc p
   join pg_namespace n on n.oid = p.pronamespace
   where n.nspname = 'public' and has_function_privilege('authenticated', p.oid, 'execute')),
  array['accept_team_invite', 'add_concern_note', 'admit_kid', 'approve_kid', 'archive_kid', 'award_collectible', 'change_member_role', 'check_in_kid', 'check_out_kid', 'check_out_override', 'class_room_for_staff', 'class_room_say', 'close_class_room', 'club_insights', 'club_local_to_utc', 'complete_quest_step', 'confirm_kid', 'create_organization', 'create_team_invite', 'decide_teacher_request', 'finish_arena_game', 'finish_work', 'follow_club', 'get_clubhouse', 'get_clubhouse_posts', 'give_star', 'grade_submission', 'hall_of_champs', 'issue_certificate', 'kid_report', 'list_clubs', 'mark_as_paid', 'mark_reading_day', 'mark_verse_heard', 'moderate_upload', 'my_account', 'my_class_room', 'my_concern_replies', 'my_concerns', 'my_feed', 'my_grown_up_code', 'my_pickup_codes', 'my_talk_lead', 'open_class_room', 'record_my_visit', 'regenerate_join_code', 'remove_member', 'reply_to_concern', 'request_to_teach', 'reset_kid_pin', 'revoke_team_invite', 'save_my_town', 'save_quiz_match', 'send_message', 'set_concern_status', 'set_talk_lead', 'staff_concern', 'staff_concern_notes', 'staff_concern_replies', 'staff_concerns', 'start_training', 'submit_assignment', 'submit_concern', 'suspend_organization', 'teacher_requests_for', 'team_members', 'town_build', 'training_answer', 'training_half_time', 'training_state', 'unsuspend_organization', 'update_my_champ'],
  'signed-in users can call exactly the intended public functions'
);

select is(
  (select array_agg(p.proname::text order by p.proname) from pg_proc p
   join pg_namespace n on n.oid = p.pronamespace
   where n.nspname = 'app' and has_function_privilege('authenticated', p.oid, 'execute')
     and p.proname in ('apply_payment', 'register_kid', 'kid_verify_pin', 'lifecycle_tick', 'attach_kid_user',
                       'discard_kid', 'new_join_code', 'audit', 'new_username')),
  null,
  'service-only functions are not callable by signed-in users'
);

select is(
  (select array_agg(p.proname::text order by p.proname) from pg_proc p
   join pg_namespace n on n.oid = p.pronamespace
   where n.nspname = 'public' and p.proname like 'svc\_%'
     and (has_function_privilege('anon', p.oid, 'execute') or has_function_privilege('authenticated', p.oid, 'execute'))),
  null,
  'server-only svc_ wrappers are callable by the service role only'
);

select is(
  (select array_agg(column_name::text order by column_name) from information_schema.column_privileges
   where table_schema = 'public' and grantee = 'authenticated' and privilege_type = 'SELECT'
     and ((table_name = 'attendance' and column_name in ('pickup_code', 'failed_pickups', 'checked_in_by', 'checked_out_by'))
       or (table_name = 'team_invites' and column_name in ('token_hash', 'created_by', 'accepted_by')))),
  null,
  'pickup codes and invite token hashes are never readable by a signed-in client'
);

select is(
  (select array_agg(c.relname::text order by c.relname) from pg_class c join pg_namespace n on n.oid = c.relnamespace
   where n.nspname = 'public' and c.relname in ('attendance', 'team_invites', 'certificates')
     and has_table_privilege('authenticated', c.oid, 'INSERT')),
  null,
  'attendance, invites and certificates are written only through functions'
);

select * from finish();
rollback;
