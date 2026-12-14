// THE payments switch. Champzz is free for everyone while this is false.
// To bring paid plans back, set PAYMENTS_ENABLED=true in the app env (Vercel)
// AND run in Supabase:  update public.platform_settings set payments_enabled = true;
// The DB flag re-enables server-side plan, kid-limit and expiry enforcement.
export const PAYMENTS_ENABLED = process.env.PAYMENTS_ENABLED === "true";
