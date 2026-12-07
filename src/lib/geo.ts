import "server-only";
import { headers } from "next/headers";

/** The four currencies Champzz sells in. Each has hand-set prices in plan_prices. */
export const CURRENCIES = ["NGN", "GBP", "EUR", "USD"] as const;
export type Currency = (typeof CURRENCIES)[number];

const EUROZONE = new Set(["AT", "BE", "HR", "CY", "EE", "FI", "FR", "DE", "GR", "IE", "IT", "LV", "LT", "LU", "MT", "NL", "PT", "SK", "SI", "ES", "AD", "MC", "SM", "VA", "ME", "XK"]);
const POUND = new Set(["GB", "GG", "JE", "IM"]);

export function currencyForCountry(country: string | null | undefined): Currency {
  const c = (country ?? "").toUpperCase();
  // Unknown country (local dev, or no edge header): the home market.
  if (!c || c === "NG") return "NGN";
  if (POUND.has(c)) return "GBP";
  if (EUROZONE.has(c)) return "EUR";
  return "USD";
}

export function isCurrency(v: unknown): v is Currency {
  return typeof v === "string" && (CURRENCIES as readonly string[]).includes(v);
}

/** Visitor's country from Vercel's edge header (null locally or when unknown). */
export async function visitorCountry(): Promise<string | null> {
  const h = await headers();
  return h.get("x-vercel-ip-country");
}

export async function visitorCurrency(): Promise<Currency> {
  return currencyForCountry(await visitorCountry());
}
