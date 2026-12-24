import "server-only";
import { createHash } from "node:crypto";
import { env } from "@/lib/env";

export const LEAKED_MESSAGE = "That password has appeared in a data leak on another site, so it is easy to guess. Please choose a different one.";

/**
 * Has this password turned up in a known data leak? Asks Have I Been Pwned with
 * only the first 5 characters of a hash, so the password never leaves here.
 * If the service cannot be reached we let the password through: an outage
 * there must not stop people signing up here.
 */
export async function isLeaked(password: string): Promise<boolean> {
  const hash = createHash("sha1").update(password).digest("hex").toUpperCase();
  try {
    const res = await fetch(`${env().LEAKED_PASSWORDS_BASE}/${hash.slice(0, 5)}`, { headers: { "Add-Padding": "true" }, signal: AbortSignal.timeout(2500), cache: "no-store" });
    if (!res.ok) return false;
    return (await res.text()).split("\n").some((line) => {
      const [tail, count] = line.trim().split(":");
      return tail === hash.slice(5) && Number(count) > 0;
    });
  } catch {
    return false;
  }
}
