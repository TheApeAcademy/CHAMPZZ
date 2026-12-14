-- Adult sign-up throttle (CHZ-SEC-003).
begin;
-- These tests cover the paid path; Champzz runs free by default (see 20261214000100).
update app.settings set payments_enabled = true;
create extension if not exists pgtap with schema extensions;
select plan(4);

select is((select bool_and(public.svc_signup_allowed('203.0.113.7')) from generate_series(1, 10)), true, 'first 10 sign-ups from one IP in 10 minutes are allowed');
select is(public.svc_signup_allowed('203.0.113.7'), false, 'the 11th sign-up from that IP is refused');
select is(public.svc_signup_allowed('203.0.113.8'), true, 'another IP is not affected');

set local role authenticated;
select throws_ok($$ select public.svc_signup_allowed('203.0.113.9') $$, '42501', null, 'signed-in users cannot call the throttle');
reset role;

select * from finish();
rollback;
