import { supabaseAdmin } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

/** Is the site able to do its job? Checked every hour by .github/workflows/uptime.yml. Says nothing about why. */
export async function GET() {
  let ok = false;
  try {
    const { error } = await supabaseAdmin().from("plans").select("id").limit(1).abortSignal(AbortSignal.timeout(8000));
    ok = !error;
  } catch { /* reported below */ }
  return Response.json({ ok }, { status: ok ? 200 : 503, headers: { "Cache-Control": "no-store" } });
}
