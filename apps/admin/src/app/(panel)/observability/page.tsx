"use client";

import { useCallback, useEffect, useState } from "react";
import { adminApi, AdminApiError } from "@/lib/client-api";
import { DataTable, Metric, PanelError, PanelHeader, PanelLoading, StatusPill } from "@/components/Panel";

interface RecordRow {
  id: string;
  workspaceId: string;
  workspaceName: string;
  featureKey: string;
  provider?: string;
  model?: string;
  promptKey?: string;
  promptVersion?: number;
  routingDecision?: string;
  status: string;
  failureReason?: string;
  latencyMs?: number;
  creditsConsumed: number;
  estimatedProviderCost?: number;
  actualProviderCost?: number;
  createdAt: string;
}

interface ObservabilityResponse {
  records: RecordRow[];
  stats: {
    totalGenerations: number;
    averageLatencyMs: number | null;
    totalCreditsConsumed: number | null;
    totalEstimatedCost: number | null;
    totalActualCost: number | null;
    totalErrors: number;
    errorRate: number;
  };
}

export default function ObservabilityPage() {
  const [data, setData] = useState<ObservabilityResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [limit, setLimit] = useState(100);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setData(await adminApi<ObservabilityResponse>(`/api/observability?limit=${limit}`));
    } catch (caught) {
      setError(caught instanceof AdminApiError ? caught.detail : "Telemetry could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, [limit]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <main className="mx-auto max-w-6xl p-4 sm:p-6 lg:p-8">
      <PanelHeader
        eyebrow="Operations"
        title="AI Observability"
        description="Review generation telemetry and metadata across the platform. Raw prompts and credentials are redacted for privacy."
        action={
          <div className="flex gap-2 items-center">
            <span className="text-sm text-ink-muted">Limit:</span>
            <select value={limit} onChange={(e) => setLimit(Number(e.target.value))} className="bg-white/5 border border-white/15 rounded px-2 py-1 text-sm">
              <option value={50}>50</option>
              <option value={100}>100</option>
              <option value={500}>500</option>
            </select>
            <button
              type="button"
              onClick={() => void load()}
              className="ml-2 rounded-lg border border-white/15 px-4 py-2 text-sm font-medium hover:bg-white/10"
            >
              Refresh
            </button>
          </div>
        }
      />
      
      {error && <PanelError message={error} onRetry={() => void load()} />}

      {loading && !data ? (
        <PanelLoading label="Loading telemetry" />
      ) : data ? (
        <>
          <section aria-label="Global Stats" className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Metric label="Total Generations" value={data.stats.totalGenerations.toLocaleString()} />
            <Metric label="Errors" value={data.stats.totalErrors.toLocaleString()} highlight={data.stats.totalErrors > 0} hint={`${(data.stats.errorRate * 100).toFixed(1)}% rate`} />
            <Metric label="Avg Latency" value={data.stats.averageLatencyMs ? `${Math.round(data.stats.averageLatencyMs)} ms` : "—"} />
            <Metric label="Credits Consumed" value={(data.stats.totalCreditsConsumed ?? 0).toLocaleString()} />
          </section>

          <section aria-labelledby="telemetry-title" className="mt-10">
            <h2 id="telemetry-title" className="font-display text-xl font-semibold">
              Recent Generation Records
            </h2>
            {data.records.length === 0 ? (
              <p className="mt-4 text-sm text-ink-muted">No telemetry records exist.</p>
            ) : (
              <div className="mt-4 overflow-x-auto rounded-xl border border-white/10">
                <table className="min-w-[1200px] w-full text-left text-sm">
                  <caption className="sr-only">Recent Generations</caption>
                  <thead className="bg-white/5 text-xs text-ink-muted">
                    <tr>
                      <th scope="col" className="p-3">Workspace</th>
                      <th scope="col" className="p-3">Feature & Prompt</th>
                      <th scope="col" className="p-3">Routing</th>
                      <th scope="col" className="p-3">Cost / Latency</th>
                      <th scope="col" className="p-3">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.records.map((record) => (
                      <tr key={record.id} className="border-t border-white/10 align-top">
                        <td className="p-3">
                          <p className="font-medium text-ink">{record.workspaceName}</p>
                          <p className="font-mono text-xs text-ink-muted mt-0.5">{record.workspaceId}</p>
                          <p className="text-xs text-ink-muted mt-1">{new Date(record.createdAt).toLocaleString()}</p>
                        </td>
                        <td className="p-3">
                          <p className="font-mono text-xs text-ink">{record.featureKey}</p>
                          {record.promptKey && (
                            <p className="text-xs text-ink-muted mt-0.5">Prompt: {record.promptKey} (v{record.promptVersion})</p>
                          )}
                        </td>
                        <td className="p-3">
                          <p className="text-xs font-semibold">{record.provider ? `${record.provider} / ${record.model}` : "—"}</p>
                          <p className="text-xs text-ink-muted mt-0.5">{record.routingDecision ?? "Unknown"}</p>
                        </td>
                        <td className="p-3">
                          <p className="text-xs font-semibold">{record.creditsConsumed} credits</p>
                          {(record.estimatedProviderCost || record.actualProviderCost) && (
                            <p className="text-xs text-ink-muted mt-0.5">Cost: ${Number(record.actualProviderCost || record.estimatedProviderCost).toFixed(5)}</p>
                          )}
                          <p className="text-xs text-ink-muted mt-0.5">Latency: {record.latencyMs ? `${record.latencyMs}ms` : "—"}</p>
                        </td>
                        <td className="p-3">
                          <StatusPill value={record.status} tone={record.status === "SUCCESS" ? "ok" : record.status === "FAILED" ? "bad" : "warn"} />
                          {record.failureReason && <p className="mt-2 max-w-xs text-xs text-red-300">{record.failureReason}</p>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      ) : null}
    </main>
  );
}
