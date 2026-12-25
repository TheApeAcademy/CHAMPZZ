// A busy Sunday morning, in about a minute: node --experimental-strip-types tests/busy-sunday.mjs
// Runs the app's real sign-in fetch against a stand-in for Supabase Auth that
// keeps its published limit: 30 at once for each address, then 1 every 2 seconds.
import { readFileSync, writeFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const dir = mkdtempSync(join(tmpdir(), "sunday-")), file = join(dir, "forward.ts");
writeFileSync(file, readFileSync(new URL("../src/lib/supabase/forward.ts", import.meta.url), "utf8").replace('import "server-only";', ""));
const { forwardVisitor } = await import(file);
process.env.SUPABASE_SECRET_KEY = "sb_secret_test";

const BURST = 30, REFILL = 0.5;
function auth(believes) {
  const seen = new Map();
  return async (_url, init) => {
    const ip = believes ? init.headers.get("sb-forwarded-for") : "our server", now = Date.now() / 1000, b = seen.get(ip) ?? { n: BURST, at: now };
    b.n = Math.min(BURST, b.n + (now - b.at) * REFILL); b.at = now; seen.set(ip, b);
    if (b.n < 1) return new Response("{}", { status: 429 }); b.n--; return new Response("{}", { status: 200 });
  };
}
/** Every church signs its children in over the same few seconds, each church on its own Wi-Fi. */
async function sunday(name, { churches, kids, over, believes }) {
  const api = auth(believes), waits = []; let locked = 0;
  await Promise.all(Array.from({ length: churches * kids }, async (_, i) => {
    await new Promise((r) => setTimeout(r, Math.random() * over * 1000)); const t = Date.now();
    const res = await forwardVisitor(api, () => `church-${i % churches}`)("https://x.supabase.co/auth/v1/token?grant_type=password", {});
    if (res.status === 200) waits.push(Date.now() - t); else locked++;
  }));
  waits.sort((a, b) => a - b);
  console.log(`${name}: ${churches * kids} children, ${locked} locked out, slowest wait ${((waits.at(-1) ?? 0) / 1000).toFixed(1)}s`);
  return locked;
}
const [usual, big, off] = await Promise.all([
  sunday("20 churches, 30 children each, all in 45 seconds", { churches: 20, kids: 30, over: 45, believes: true }),
  sunday("3 churches, 45 children each, all in 45 seconds", { churches: 3, kids: 45, over: 45, believes: true }),
  sunday("The same 20 churches with address forwarding left off in Supabase", { churches: 20, kids: 30, over: 45, believes: false }),
]);
if (usual || big) { console.error("Children were locked out"); process.exit(1); }
if (!off) { console.error("The stand-in is not limiting anything"); process.exit(1); }
