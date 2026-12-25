import "server-only";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import type { Database } from "@/types/database";
import { env } from "@/lib/env";
import { requestIp } from "@/lib/request-ip";
import { forwardVisitor } from "./forward";

/** Same as fetch, but an unreachable or failing backend shows up in the server logs instead of looking like empty data. */
const watchedFetch: typeof fetch = async (input, init) => {
  const path = new URL(input instanceof Request ? input.url : input).pathname;
  try {
    const res = await fetch(input, init);
    if (res.status >= 500) console.error(`[backend] ${res.status} on ${path}`);
    return res;
  } catch (e) {
    console.error(`[backend] unreachable: ${path}`);
    throw e;
  }
};

/** True when Supabase could not be reached or failed, as opposed to saying no. */
export function isOutage(error: { status?: number; name?: string } | null | undefined): boolean {
  return Boolean(error && (error.name === "AuthRetryableFetchError" || error.status === 0 || (error.status ?? 0) >= 500));
}
export const OUTAGE_MESSAGE = "We can't reach Champzz right now. Nothing is wrong with your account. Please try again in a few minutes.";

/** Per-request client acting as the signed-in user. RLS applies. */
export async function supabaseServer() {
  const cookieStore = await cookies();
  const e = env();
  return createServerClient<Database>(e.NEXT_PUBLIC_SUPABASE_URL, e.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
    global: { fetch: forwardVisitor(watchedFetch, requestIp) },
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (items) => {
        try {
          for (const { name, value, options } of items) cookieStore.set(name, value, options);
        } catch {
          // Called from a Server Component, where cookies are read-only. The
          // proxy refreshes the session on the next request instead.
        }
      },
    },
  });
}
