import "server-only";
import { headers } from "next/headers";

export const ipFrom = (h: { get(name: string): string | null }) => (h.get("x-forwarded-for") ?? "").split(",")[0]!.trim() || h.get("x-real-ip") || "unknown";

/** The caller's address, for rate limits only. */
export async function requestIp(): Promise<string> {
  return ipFrom(await headers());
}
