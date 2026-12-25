import "server-only";

/**
 * Supabase Auth limits sign-ins by address. We sign people in from our server,
 * so without this every church would share one address and one limit.
 *
 * Requests that sign someone in or refresh their session are sent with the
 * secret key and the visitor's own address. Supabase only believes the address
 * when the secret key comes with it, and only when "IP address forwarding" is
 * on (Authentication > Rate Limits). A short burst past the limit, such as a
 * class signing in together, waits a moment and tries again (tests/busy-sunday.mjs).
 */
export function forwardVisitor(base: typeof fetch, ip: () => Promise<string> | string, retries = 4): typeof fetch {
  return async (input, init) => {
    const secret = process.env.SUPABASE_SECRET_KEY, path = new URL(input instanceof Request ? input.url : input).pathname;
    if (!path.endsWith("/auth/v1/token") || !secret?.startsWith("sb_secret_")) return base(input, init);
    const headers = new Headers(init?.headers ?? (input instanceof Request ? input.headers : undefined));
    headers.set("apikey", secret);
    headers.set("authorization", `Bearer ${secret}`);
    headers.set("sb-forwarded-for", await ip());
    let res = await base(input, { ...init, headers });
    for (let i = 0; res.status === 429 && i < retries; i++) {
      await new Promise((r) => setTimeout(r, (i + 1) * 700 + Math.random() * 1600));
      res = await base(input, { ...init, headers });
    }
    return res;
  };
}
