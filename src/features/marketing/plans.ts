import "server-only";
import { supabaseServer } from "@/lib/supabase/server";
import { CURRENCIES, type Currency } from "@/lib/geo";

export type PublicPlan = { id: string; name: string; kidLimit: number | null; amountMinor: number; currency: string };

/** Active monthly prices in one currency, straight from the plans table (editable by Super Admin). */
export async function getPublicPlans(currency: Currency = "NGN"): Promise<PublicPlan[]> {
  const supabase = await supabaseServer();
  const { data } = await supabase
    .from("plan_prices")
    .select("id, amount_minor, currency, billing_interval, plans!inner(name, kid_limit, sort, active)")
    .eq("currency", currency)
    .eq("billing_interval", "month")
    .eq("active", true);
  return (data ?? [])
    .filter((p) => p.plans.active)
    .sort((a, b) => a.plans.sort - b.plans.sort)
    .map((p) => ({ id: p.id, name: p.plans.name, kidLimit: p.plans.kid_limit, amountMinor: p.amount_minor, currency: p.currency }));
}

const PRICED = ["starter", "basic", "pro"];

/** Starter, Basic and Pro monthly prices in major units for every currency that has all three. */
export async function getPriceTable(): Promise<Partial<Record<Currency, number[]>>> {
  const supabase = await supabaseServer();
  const { data } = await supabase
    .from("plan_prices")
    .select("amount_minor, currency, plans!inner(code, active)")
    .eq("billing_interval", "month")
    .eq("active", true)
    .in("currency", [...CURRENCIES]);
  const table: Partial<Record<Currency, number[]>> = {};
  for (const cur of CURRENCIES) {
    const row = PRICED.map((code) => (data ?? []).find((p) => p.currency === cur && p.plans.active && p.plans.code === code)?.amount_minor);
    if (row.every((n) => typeof n === "number")) table[cur] = row.map((n) => (n as number) / 100);
  }
  return table;
}

export function formatPrice(minor: number, currency: string) {
  const locale = currency === "NGN" ? "en-NG" : currency === "GBP" ? "en-GB" : currency === "EUR" ? "en-IE" : "en-US";
  return new Intl.NumberFormat(locale, { style: "currency", currency, maximumFractionDigits: 0 }).format(minor / 100);
}
