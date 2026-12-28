import Link from "next/link";
import { prisma } from "@socialapp/db";
import { AuthShell } from "@/components/auth/AuthShell";
import { formatPlanAmount, PRICE_NOTE } from "@/lib/public-plans";
import { normalizePlanName } from "@/lib/plan-reservation";
import { SignupForm, type SignupPlanOption } from "./SignupForm";
export const dynamic = "force-dynamic";
export const metadata = {
  title: "Reserve your workspace",
  description: "Choose a plan and reserve your SocialApp workspace. Our team contacts you to activate it.",
};
export default async function SignupPage({ searchParams }: { searchParams: Promise<{ plan?: string | string[] }> }) {
  const params = await searchParams;
  const rows = await prisma.plan.findMany({
    where: { isActive: true, priceMonthlyCents: { gt: 0 }, name: { not: "FREE" } },
    orderBy: { priceMonthlyCents: "asc" },
    select: { name: true, priceMonthlyCents: true, priceMonthlyUsdCents: true, credits: true },
  });
  const plans: SignupPlanOption[] = rows.map((row) => ({
    value: row.name.toLowerCase(),
    label: row.name[0] + row.name.slice(1).toLowerCase(),
    credits: row.credits,
    inr: `${formatPlanAmount("INR", row.priceMonthlyCents)} ${PRICE_NOTE.INR}`,
    usd: row.priceMonthlyUsdCents == null ? null : `${formatPlanAmount("USD", row.priceMonthlyUsdCents)} ${PRICE_NOTE.USD}`,
  }));
  const requested = normalizePlanName(Array.isArray(params.plan) ? params.plan[0] : params.plan)?.toLowerCase();
  const initialPlan = plans.find((plan) => plan.value === requested)?.value ?? plans[0]?.value ?? "";
  return (
    <AuthShell>
      <div className="rounded-2xl border border-white/20 bg-surface-raised/95 p-6 shadow-2xl backdrop-blur-sm sm:p-8">
        <div className="mb-7">
          <h2 className="font-display text-2xl font-semibold tracking-tight text-ink">Reserve your workspace</h2>
          <p className="mt-1.5 text-sm text-ink-muted">Pick a plan and create your account. Our team will contact you to activate it.</p>
        </div>
        <SignupForm plans={plans} initialPlan={initialPlan} />
        <p className="mt-6 border-t border-ink/10 pt-5 text-center text-sm text-ink-muted">
          Already have an account?{" "}
          <Link href="/login" className="font-semibold text-primary-700 hover:text-primary-900">
            Sign in
          </Link>
        </p>
      </div>
      <p className="mt-4 text-center text-xs text-white/50">
        Passwords are hashed with bcrypt. We never post without your approval.
      </p>
    </AuthShell>
  );
}
