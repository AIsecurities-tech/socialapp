"use client";

import { useCallback, useEffect, useState } from "react";
import { adminApi } from "@/lib/client-api";

interface UsageResponse {
  windowDays: number; currentMrrUsd: number; estimatedAiCostUsd: number; estimatedContributionUsd: number;
  byProvider: { provider: string; costUsd: number; creditsSpent: number; requests: number }[];
  daily: { day: string; cost: number }[];
}

export default function AdminCostsPage() {
  const [data, setData] = useState<UsageResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(async () => { setLoading(true); setError(null); try { setData(await adminApi<UsageResponse>("/api/usage?days=30")); } catch (caught) { setError(caught instanceof Error ? caught.message : "Usage data could not be loaded."); } finally { setLoading(false); } }, []);
  useEffect(() => { void load(); }, [load]);

  return <main className="mx-auto max-w-6xl p-4 sm:p-6 lg:p-8"><header><p className="text-sm font-medium text-primary-500">Commercial</p><h1 className="mt-1 font-display text-3xl font-semibold">Usage and cost</h1><p className="mt-2 text-sm text-ink-muted">Current monthly recurring plan value compared with estimated AI provider cost over the last 30 days. This is not recognized revenue.</p></header>
    {error && <div role="alert" className="mt-6 rounded-lg border border-error/30 bg-error/10 p-4 text-sm text-red-200">{error}<button type="button" onClick={() => void load()} className="ml-3 font-semibold underline">Retry</button></div>}
    {loading ? <div className="mt-8 h-40 animate-pulse rounded-xl bg-white/5" aria-label="Loading usage" /> : data && <><section aria-label="Commercial estimates" className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-3"><Metric label="Current MRR" value={`$${data.currentMrrUsd.toFixed(2)}`} /><Metric label={`Estimated AI cost (${data.windowDays}d)`} value={`$${data.estimatedAiCostUsd.toFixed(2)}`} /><Metric label="Estimated contribution" value={`$${data.estimatedContributionUsd.toFixed(2)}`} highlight /></section>
      <div className="mt-10 grid gap-8 xl:grid-cols-2"><section><h2 className="font-display text-lg font-semibold">Cost by provider</h2><div className="mt-3 overflow-x-auto rounded-xl border border-white/10"><table className="min-w-[520px] w-full text-left text-sm"><caption className="sr-only">Estimated AI cost by provider</caption><thead className="bg-white/5 text-xs text-ink-muted"><tr><th scope="col" className="p-3">Provider</th><th scope="col" className="p-3">Requests</th><th scope="col" className="p-3">Credits</th><th scope="col" className="p-3">Estimated cost</th></tr></thead><tbody>{data.byProvider.map((provider) => <tr key={provider.provider} className="border-t border-white/10"><td className="p-3 font-medium">{provider.provider}</td><td className="p-3">{provider.requests}</td><td className="p-3">{provider.creditsSpent}</td><td className="p-3">${provider.costUsd.toFixed(4)}</td></tr>)}</tbody></table>{data.byProvider.length === 0 && <p className="p-6 text-sm text-ink-muted">No provider usage in this window.</p>}</div></section>
      <section><h2 className="font-display text-lg font-semibold">Daily estimated cost</h2><div className="mt-3 rounded-xl border border-white/10 p-4">{data.daily.length ? <div className="space-y-2">{data.daily.map((row) => <div key={row.day} className="flex items-center justify-between border-b border-white/10 py-2 text-sm last:border-0"><time dateTime={row.day} className="text-ink-muted">{row.day}</time><span className="font-medium">${Number(row.cost).toFixed(4)}</span></div>)}</div> : <p className="text-sm text-ink-muted">No daily usage in this window.</p>}</div></section></div></>}
  </main>;
}
function Metric({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) { return <article className={`card-surface p-5 ${highlight ? "ring-1 ring-accent" : ""}`}><p className="text-xs font-medium text-ink-muted">{label}</p><p className="mt-2 font-display text-2xl font-semibold">{value}</p></article>; }
