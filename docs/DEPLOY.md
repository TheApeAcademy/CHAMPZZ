# Deployment state

## Supabase (production database)

- Project: `champzz`, ref `aoalfbqwjzvkkoawikii`, region eu-west-1, org "TheApeAcademy's Org" (free plan). Created 2026-11-25 on Banks's instruction.
- To free the free-plan slot, the CCT demo project `mfm-childrens-ministry` was **paused** on Banks's instruction (it can be restored from the Supabase dashboard).
- Migrations applied through the Supabase connector: `foundation`, `service_wrappers`, `schedule_lifecycle`.
- `signup_throttle` (20261204000100) applied to production 2026-12-04, before the code that calls it. The connector stores them under its own timestamps, not the file names in `supabase/migrations/`.
- `gbp_eur_usd_prices` (20261207000100) applied to production 2026-12-07: GBP, EUR and USD monthly prices 20 / 45 / 85 next to NGN 20,000 / 45,000 / 85,000. Insert only.
- Verified on 2026-11-25: fingerprints of every function body, policy, column, constraint, table grant, column grant and function grant match the local database that passed the test suites; RLS is on for every table; the daily lifecycle cron job is scheduled.
- Security advisor: only intended items (the pinned public and signed-in functions, and three deny-all tables).

## Vercel

- Project `champzz` (`prj_k2VijS5DpBEZ2A8ky5x6c1k1EEDs`) in team "TheApeAcademy's projects", linked to GitHub `TheApeAcademy/CHAMPZZ`, functions in `dub1` (Dublin, next to the database), Node 22.
- Address: `https://champzz.vercel.app`. Vercel builds the live site from the `production` branch, never from `main` (`vercel.json`). Only the `release` job in `.github/workflows/ci.yml` moves `production`, and only to a `main` commit whose tests all passed.
- Vercel Authentication protects every non-custom-domain address, so only signed-in team members can open it for now.
- Set: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `OFFLINE_BANK_NAME`, `OFFLINE_ACCOUNT_NUMBER`, `OFFLINE_ACCOUNT_NAME`, `ENABLE_TEST_HOOKS=0`.
- Derived automatically until a domain exists: `APP_URL` (the deployment address). `KID_EMAIL_DOMAIN` falls back to the fixed value `kids.champzz.vercel.app`: keep it when a domain is added, because username sign-ins are keyed on it. `KID_AUTH_SECRET` is derived from `SUPABASE_SECRET_KEY` when unset.

## Before the next release

1. **Production branch.** Vercel > champzz > Settings > Environments > Production > Branch Tracking: `production`. Until this is done nothing new goes live.
2. **Database.** The live project is paused. Restore it, then apply every migration in `supabase/migrations/` that it does not have yet, before the new code goes live. `open_doors` (20261224000200) deletes the old AI helper tables and what is in them.
3. **Two-step sign-in.** Supabase > Authentication > Multi-factor: turn on TOTP (enrol and verify). Champzz admins cannot open the console until they set it up under Account.
4. **Leaked passwords.** Checked by the app itself (`src/lib/auth/leaked-password.ts`, Have I Been Pwned, only the first 5 characters of a hash are sent). Nothing to switch on.
5. **Alerts.** Vercel > Environment Variables: `ALERT_EMAIL` (where to write) and `RESEND_API_KEY` (from resend.com). Crashes on the live site are then emailed, at most one every 15 minutes per server. Separately, `.github/workflows/uptime.yml` checks `/api/health` every hour and opens a GitHub issue when the site is down, which GitHub emails to its owner. If the address changes, set the repository variable `SITE_URL`.
6. **Tidy up.** Delete `GEMINI_API_KEY` from Vercel. The AI helper is gone.
7. Supabase > Authentication > URL Configuration: Site URL and `/auth/callback` redirect must match the live address.
8. **Sign-in limits.** Supabase limits sign-ins by address, and our server signs everyone in. Supabase > Authentication > Rate Limits: turn on **IP address forwarding** and raise the token refresh limit. It also needs `SUPABASE_SECRET_KEY` in Vercel (a key that starts `sb_secret_`). In `tests/busy-sunday.mjs`, which copies the published limits, 600 children sign in within 45 seconds with it on; with it off most are locked out.
9. **A named adult for each church.** Settings > Who reads Talk to Someone. The dashboard reminds a club until it has chosen. Do not open a church to children before it has.
10. Before real families use it: custom domain, a proper email sender, email confirmation, a Vercel plan that allows commercial use, and a lawyer's look at `/privacy`, `/terms` and children's sign-up for every launch country.

## How children's accounts work

- `/start`: a child says their age, picks 4 pictures and agrees to the rules. Only an age band is kept. No name, email or photo.
- 13 and over: the account opens at once.
- Under 13 with no club code: nothing is created or stored on our side. They play as a guest (`/tour`, saved on that device only), or a grown-up makes the account (`/signup?for=child`, then `/p`). The database refuses anything else (`svc_open_kid_account`). A guest's town moves into their account when they first sign in on that device.
- Under 13 without consent on record (older accounts): `save_my_town` stores nothing, and writing and recording stay closed until a grown-up joins (`/approve`).
- With a club code: a leader has to let them in first (`admit_kid`), and confirms a parent has agreed.
- Deletion: a child (their pictures), a parent, a club leader, an adult (password) or a whole club. Old accounts and logs are cleared nightly by `app.clear_old_data()`.
