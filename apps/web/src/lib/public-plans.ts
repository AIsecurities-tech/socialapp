import type { Plan } from "@prisma/client";
// Whole amounts drop the decimals ("$29"); anything else always shows two ("$59.50").
const formatters = {
  INR: [
    new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }),
    new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }),
  ],
  USD: [
    new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }),
    new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }),
  ],
} as const;
const count = new Intl.NumberFormat("en-IN");
export type Currency = "INR" | "USD";
/** Minor units (paise / cents) to a display amount. Shared by plan cards and the compare table. */
export function formatPlanAmount(currency: Currency, minorUnits: number): string {
  return formatters[currency][minorUnits % 100 === 0 ? 0 : 1].format(minorUnits / 100);
}
/** Text shown beside the amount for each currency. */
export const PRICE_NOTE: Record<Currency, string> = { INR: "+ GST", USD: "per month, taxes may apply" };
export const publicPlanFields = {
  name: true, credits: true, priceMonthlyCents: true, priceMonthlyUsdCents: true, textGenLimit: true, imageGenLimit: true,
  videoGenLimit: true, maxBrands: true, maxUsers: true, maxPlatforms: true, automationEnabled: true, advancedAiEnabled: true,
} as const;
export function formatPublicPlan(row: Pick<Plan, keyof typeof publicPlanFields>) {
  return {
    name: /^[A-Z]+$/.test(row.name) ? row.name[0] + row.name.slice(1).toLowerCase() : row.name,
    href: `/signup?plan=${encodeURIComponent(row.name.toLowerCase())}`,
    /** INR with GST note; kept for callers that read the original field. */
    price: `${formatPlanAmount("INR", row.priceMonthlyCents)} ${PRICE_NOTE.INR}`,
    amountInr: formatPlanAmount("INR", row.priceMonthlyCents),
    amountUsd: row.priceMonthlyUsdCents == null ? null : formatPlanAmount("USD", row.priceMonthlyUsdCents),
    highlight: row.name.toUpperCase() === "PRO",
    credits: count.format(row.credits), copy: count.format(row.textGenLimit), images: count.format(row.imageGenLimit),
    videos: count.format(row.videoGenLimit), brands: count.format(row.maxBrands), people: count.format(row.maxUsers),
    platforms: count.format(row.maxPlatforms), automation: row.automationEnabled, advancedAi: row.advancedAiEnabled,
  };
}
/** Amount and note for a currency; falls back to INR when no USD price is configured. */
export function pickPrice(plan: { amountInr: string; amountUsd: string | null }, currency: Currency) {
  const useUsd = currency === "USD" && plan.amountUsd !== null;
  return { amount: useUsd ? (plan.amountUsd as string) : plan.amountInr, note: PRICE_NOTE[useUsd ? "USD" : "INR"] };
}
