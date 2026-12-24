import type { Instrumentation } from "next";

const QUIET_MS = 15 * 60_000;
const lastSent = new Map<string, number>();

/**
 * Emails the owner when a page or action crashes. Needs ALERT_EMAIL and
 * RESEND_API_KEY. Carries the route pattern and the error's reference only:
 * never a name, an address, form contents or the error text, which could hold
 * any of those. One email per route every 15 minutes from each server.
 */
export const onRequestError: Instrumentation.onRequestError = async (error, request, context) => {
  const to = process.env.ALERT_EMAIL, key = process.env.RESEND_API_KEY;
  if (!to || !key || process.env.VERCEL_ENV === "preview") return;
  const now = Date.now();
  if (now - (lastSent.get(context.routePath) ?? 0) < QUIET_MS) return;
  lastSent.set(context.routePath, now);
  const digest = (error as { digest?: string })?.digest ?? "none";
  try {
    await fetch(`${process.env.RESEND_API_BASE ?? "https://api.resend.com"}/emails`, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      signal: AbortSignal.timeout(5000),
      body: JSON.stringify({
        from: process.env.ALERT_FROM ?? "Champzz alerts <onboarding@resend.dev>",
        to: [to],
        subject: `Champzz: something crashed on ${context.routePath}`,
        text: [
          `Someone just saw an error on ${context.routePath}.`,
          `Kind: ${context.routeType}, ${request.method}`,
          `Reference: ${digest}`,
          "",
          "Open the champzz project in Vercel, go to Logs, and search for the reference to see what happened.",
          "You will not get another email about this page for 15 minutes.",
        ].join("\n"),
      }),
    });
  } catch {
    console.error("[alerts] could not send the alert email");
  }
};
