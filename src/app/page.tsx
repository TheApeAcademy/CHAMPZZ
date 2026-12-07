import LandingV2 from "@/features/marketing/landing-v2/landing-v2";
import { getPriceTable } from "@/features/marketing/plans";
import { visitorCurrency } from "@/lib/geo";

export default async function Home() {
  // Live Starter / Basic / Pro prices for NGN, GBP, EUR and USD, opened on the visitor's currency.
  const [prices, currency] = await Promise.all([getPriceTable(), visitorCurrency()]);
  return <LandingV2 prices={prices} currency={prices[currency] ? currency : "NGN"} />;
}
