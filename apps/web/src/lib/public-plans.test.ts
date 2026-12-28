import { describe, expect, it } from "vitest";
import { formatPlanAmount, formatPublicPlan, pickPrice, PRICE_NOTE } from "./public-plans";

const row = {
  name: "STARTER", credits: 200, priceMonthlyCents: 199900, priceMonthlyUsdCents: 2900, textGenLimit: 60, imageGenLimit: 20,
  videoGenLimit: 0, maxBrands: 1, maxUsers: 2, maxPlatforms: 3, automationEnabled: false, advancedAiEnabled: false,
};

describe("plan price formatting", () => {
  it("formats INR with Indian grouping and USD with a dollar sign", () => {
    expect(formatPlanAmount("INR", 199900)).toBe("₹1,999");
    expect(formatPlanAmount("INR", 12345600)).toBe("₹1,23,456");
    expect(formatPlanAmount("USD", 2900)).toBe("$29");
    expect(formatPlanAmount("USD", 5950)).toBe("$59.50");
  });

  it("builds a lower-case signup link and both amounts", () => {
    const plan = formatPublicPlan(row);
    expect(plan.href).toBe("/signup?plan=starter");
    expect(plan.price).toBe("₹1,999 + GST");
    expect(plan.amountUsd).toBe("$29");
  });

  it("picks the currency note, falling back to INR without a USD price", () => {
    const plan = formatPublicPlan(row);
    expect(pickPrice(plan, "USD")).toEqual({ amount: "$29", note: PRICE_NOTE.USD });
    expect(pickPrice(plan, "INR")).toEqual({ amount: "₹1,999", note: "+ GST" });
    const noUsd = formatPublicPlan({ ...row, priceMonthlyUsdCents: null });
    expect(pickPrice(noUsd, "USD")).toEqual({ amount: "₹1,999", note: "+ GST" });
  });
});
