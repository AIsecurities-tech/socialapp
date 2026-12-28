"use client";

import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { EmptyState, ErrorBlock, LoadingBlock, PageHeader, Tabs } from "@/components/dashboard/PageShell";

interface PlanRow {
  id: string;
  name: string;
  priceMonthlyCents: number;
  credits: number;
  textGenLimit: number;
  imageGenLimit: number;
  videoGenLimit: number;
  maxPlatforms: number;
  maxBrands: number;
  maxUsers: number;
  automationEnabled: boolean;
  advancedAiEnabled: boolean;
}

interface BillingSummary {
  workspace: { id: string; name: string };
  subscription: {
    status: string;
    currentPeriodEnd: string | null;
    plan: {
      name: string;
      credits: number;
      textGenLimit: number;
      imageGenLimit: number;
      maxBrands: number;
      maxPlatforms: number;
      priceMonthlyCents: number;
    };
  };
  usage: {
    creditBalance: number;
    brands: number;
    connectedAccounts: number;
    publishedPosts: number;
    byOperation: Record<string, { count: number; creditsSpent: number }>;
  };
  plans: PlanRow[];
  creditHistory: { id: string; amount: number; reason: string; balanceAfter: number; createdAt: string }[];
  currentPlanName: string;
  checkout: { available: boolean; reason: string };
  invoices: unknown[];
}

const TABS = [
  { id: "plan", label: "Current Plan" },
  { id: "usage", label: "Usage & Credits" },
  { id: "upgrade", label: "Upgrade" },
  { id: "history", label: "Billing History" },
];

export default function BillingPage() {
  const tab = useSearchParams().get("tab") ?? "plan";
  const [summary, setSummary] = useState<BillingSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/billing/summary", { cache: "no-store" });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(typeof data.error === "string" ? data.error : "Billing data could not be loaded.");
      setSummary(data);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Billing data could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div>
      <PageHeader
        eyebrow="Billing"
        title="Plan and usage"
        description="Every figure here is read from this workspace's subscription and credit ledger."
      />
      <Tabs tabs={TABS} current={tab} basePath="/dashboard/billing" />

      {loading ? (
        <LoadingBlock label="Loading billing data" />
      ) : error || !summary ? (
        <ErrorBlock message={error ?? "Billing data could not be loaded."} onRetry={() => void load()} />
      ) : (
        <>
          {tab === "plan" && <PlanTab summary={summary} />}
          {tab === "usage" && <UsageTab summary={summary} />}
          {tab === "upgrade" && <UpgradeTab summary={summary} />}
          {tab === "history" && <HistoryTab summary={summary} />}
        </>
      )}
    </div>
  );
}

function PlanTab({ summary }: { summary: BillingSummary }) {
  const plan = summary.subscription.plan;
  return (
    <div className="space-y-6">
      <section className="card-surface flex flex-col gap-6 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="font-display text-2xl font-semibold text-ink">{formatLabel(plan.name)}</h2>
            <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusClass(summary.subscription.status)}`}>
              {formatLabel(summary.subscription.status)}
            </span>
          </div>
          <p className="mt-3 max-w-xl text-sm leading-6 text-ink-muted">
            {plan.priceMonthlyCents === 0 ? "No monthly subscription charge." : `₹${(plan.priceMonthlyCents / 100).toFixed(0)} per month.`}
            {summary.subscription.currentPeriodEnd
              ? ` Current period ends ${new Date(summary.subscription.currentPeriodEnd).toLocaleDateString()}.`
              : ""}
          </p>
        </div>
        <div className="sm:text-right">
          <button type="button" disabled className="rounded-lg bg-accent px-5 py-3 text-sm font-semibold text-white opacity-55">
            Self-serve checkout unavailable
          </button>
          <p className="mt-2 max-w-xs text-xs leading-5 text-ink-muted">{summary.checkout.reason}</p>
        </div>
      </section>

      <section aria-labelledby="included-title">
        <h2 id="included-title" className="text-lg font-semibold text-ink">
          What this plan includes
        </h2>
        <dl className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Fact label="Monthly credits" value={plan.credits.toLocaleString()} />
          <Fact label="Text generations" value={plan.textGenLimit.toLocaleString()} />
          <Fact label="Image generations" value={plan.imageGenLimit.toLocaleString()} />
          <Fact label="Brands" value={plan.maxBrands.toLocaleString()} />
        </dl>
      </section>
    </div>
  );
}

function UsageTab({ summary }: { summary: BillingSummary }) {
  const plan = summary.subscription.plan;
  const textUsage = summary.usage.byOperation.TEXT_GENERATION?.count ?? 0;
  const imageUsage = summary.usage.byOperation.IMAGE_GENERATION?.count ?? 0;

  return (
    <div className="space-y-8">
      <section aria-labelledby="usage-title">
        <h2 id="usage-title" className="text-lg font-semibold text-ink">
          Current usage
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Meter label="Credit balance" value={summary.usage.creditBalance} limit={plan.credits} />
          <Meter label="Text generations" value={textUsage} limit={plan.textGenLimit} />
          <Meter label="Image generations" value={imageUsage} limit={plan.imageGenLimit} />
          <Meter label="Brands" value={summary.usage.brands} limit={plan.maxBrands} />
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Meter label="Verified connections" value={summary.usage.connectedAccounts} limit={plan.maxPlatforms} />
          <Meter label="Published posts" value={summary.usage.publishedPosts} />
        </div>
      </section>

      <section aria-labelledby="operation-title">
        <h2 id="operation-title" className="text-lg font-semibold text-ink">
          Credits by operation
        </h2>
        {Object.keys(summary.usage.byOperation).length === 0 ? (
          <div className="card-surface mt-4 p-6">
            <p className="text-sm text-ink-muted">No metered operations have been recorded for this workspace yet.</p>
          </div>
        ) : (
          <div className="mt-4 overflow-x-auto rounded-xl border border-ink/15">
            <table className="w-full min-w-[480px] text-left text-sm">
              <caption className="sr-only">Credits consumed by operation type</caption>
              <thead className="border-b border-ink/15 bg-surface text-xs font-semibold text-ink-muted">
                <tr>
                  <th scope="col" className="px-5 py-3">Operation</th>
                  <th scope="col" className="px-5 py-3">Requests</th>
                  <th scope="col" className="px-5 py-3">Credits spent</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/10 bg-surface-raised">
                {Object.entries(summary.usage.byOperation).map(([operation, row]) => (
                  <tr key={operation}>
                    <th scope="row" className="px-5 py-3 font-medium text-ink">{formatLabel(operation)}</th>
                    <td className="px-5 py-3 text-ink-muted">{row.count.toLocaleString()}</td>
                    <td className="px-5 py-3 text-ink-muted">{row.creditsSpent.toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

function UpgradeTab({ summary }: { summary: BillingSummary }) {
  if (summary.plans.length === 0) {
    return <EmptyState title="No plans published" description="No active plans are configured in this deployment." />;
  }

  return (
    <div className="space-y-6">
      <div className="rounded-lg border border-primary-700/25 bg-primary-50 p-4 text-sm leading-6 text-primary-900">
        {summary.checkout.reason}
      </div>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {summary.plans.map((plan) => {
          const current = plan.name === summary.currentPlanName;
          return (
            <article
              key={plan.id}
              className={`flex flex-col rounded-xl border p-5 ${current ? "border-primary-700 bg-primary-50" : "border-ink/15 bg-surface-raised"}`}
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-lg font-semibold text-ink">{formatLabel(plan.name)}</h3>
                {current && (
                  <span className="rounded-full bg-primary-700 px-2.5 py-1 text-xs font-semibold text-white">Current</span>
                )}
              </div>
              <p className="mt-3 font-display text-3xl font-semibold text-ink">
                {plan.priceMonthlyCents === 0 ? "Free" : `₹${(plan.priceMonthlyCents / 100).toFixed(0)}`}
                {plan.priceMonthlyCents > 0 && <span className="text-sm font-normal text-ink-muted">/mo</span>}
              </p>
              <ul className="mt-5 flex-1 space-y-2 text-sm text-ink-muted">
                <li>{plan.credits.toLocaleString()} credits per month</li>
                <li>{plan.textGenLimit.toLocaleString()} text generations</li>
                <li>{plan.imageGenLimit.toLocaleString()} image generations</li>
                <li>{plan.videoGenLimit.toLocaleString()} video generations</li>
                <li>{plan.maxBrands} {plan.maxBrands === 1 ? "brand" : "brands"} · {plan.maxUsers} {plan.maxUsers === 1 ? "user" : "users"}</li>
                <li>{plan.maxPlatforms} platforms</li>
                <li className={plan.automationEnabled ? "text-success" : ""}>
                  {plan.automationEnabled ? "Automation included" : "No automation"}
                </li>
                <li className={plan.advancedAiEnabled ? "text-success" : ""}>
                  {plan.advancedAiEnabled ? "Advanced AI models" : "Standard AI models"}
                </li>
              </ul>
              <button
                type="button"
                disabled
                className="mt-5 rounded-lg border border-ink/15 bg-surface px-4 py-2.5 text-sm font-semibold text-ink-muted opacity-70"
              >
                {current ? "Your plan" : "Contact us to switch"}
              </button>
            </article>
          );
        })}
      </div>
    </div>
  );
}

function HistoryTab({ summary }: { summary: BillingSummary }) {
  return (
    <div className="space-y-8">
      <section aria-labelledby="invoice-title">
        <h2 id="invoice-title" className="text-lg font-semibold text-ink">
          Invoices
        </h2>
        <div className="card-surface mt-4 p-6">
          <p className="text-sm leading-6 text-ink-muted">
            No invoice records exist. Invoices appear here only once hosted checkout is live and invoice events are persisted from
            the payment provider — nothing is shown speculatively.
          </p>
        </div>
      </section>

      <section aria-labelledby="ledger-title">
        <h2 id="ledger-title" className="text-lg font-semibold text-ink">
          Credit ledger
        </h2>
        {summary.creditHistory.length === 0 ? (
          <div className="card-surface mt-4 p-6">
            <p className="text-sm text-ink-muted">No credit movements have been recorded yet.</p>
          </div>
        ) : (
          <div className="mt-4 overflow-x-auto rounded-xl border border-ink/15">
            <table className="w-full min-w-[560px] text-left text-sm">
              <caption className="sr-only">Credit grants and spend</caption>
              <thead className="border-b border-ink/15 bg-surface text-xs font-semibold text-ink-muted">
                <tr>
                  <th scope="col" className="px-5 py-3">When</th>
                  <th scope="col" className="px-5 py-3">Reason</th>
                  <th scope="col" className="px-5 py-3">Change</th>
                  <th scope="col" className="px-5 py-3">Balance after</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/10 bg-surface-raised">
                {summary.creditHistory.map((row) => (
                  <tr key={row.id}>
                    <td className="px-5 py-3 text-ink-muted">{new Date(row.createdAt).toLocaleString()}</td>
                    <th scope="row" className="px-5 py-3 font-medium text-ink">{formatLabel(row.reason)}</th>
                    <td className={`px-5 py-3 font-semibold ${row.amount < 0 ? "text-error" : "text-success"}`}>
                      {row.amount > 0 ? `+${row.amount}` : row.amount}
                    </td>
                    <td className="px-5 py-3 text-ink-muted">{row.balanceAfter.toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="card-surface p-4">
      <dt className="text-sm font-medium text-ink-muted">{label}</dt>
      <dd className="mt-2 font-display text-2xl font-semibold text-ink">{value}</dd>
    </div>
  );
}

function Meter({ label, value, limit }: { label: string; value: number; limit?: number }) {
  const percentage = limit && limit > 0 ? Math.min(100, Math.max(0, (value / limit) * 100)) : 0;
  return (
    <article className="card-surface p-4">
      <p className="text-sm font-medium text-ink-muted">{label}</p>
      <p className="mt-2 font-display text-2xl font-semibold text-ink">
        {value.toLocaleString()}
        {typeof limit === "number" && <span className="text-sm font-normal text-ink-muted"> / {limit.toLocaleString()}</span>}
      </p>
      {typeof limit === "number" && (
        <div
          className="mt-3 h-1.5 overflow-hidden rounded-full bg-ink/10"
          role="progressbar"
          aria-valuenow={Math.round(percentage)}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={label}
        >
          <div className="h-full rounded-full bg-primary-700" style={{ width: `${percentage}%` }} />
        </div>
      )}
    </article>
  );
}

function formatLabel(value: string) {
  return value.toLowerCase().replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function statusClass(status: string) {
  if (status === "ACTIVE" || status === "TRIALING") return "bg-success/10 text-success";
  if (status === "PAST_DUE") return "bg-warning/10 text-warning";
  return "bg-error/10 text-error";
}
