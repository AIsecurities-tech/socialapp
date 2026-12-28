"use client";

import { useCallback, useEffect, useState } from "react";
import { AdminApiError, adminApi } from "@/lib/client-api";
import { DataTable, Metric, PanelError, PanelHeader, PanelLoading } from "@/components/Panel";

interface AnalyticsResponse {
  windowDays: number;
  totals: { workspaces: number; newWorkspaces: number; users: number; brands: number; connectedAccounts: number; postsInWindow: number };
  postsByStatus: Record<string, number>;
  generations: { operation: string; requests: number; creditsSpent: number }[];
  planDistribution: { plan: string; workspaces: number }[];
  topWorkspaces: { workspaceId: string; name: string; creditsSpent: number }[];
  engagement: { available: boolean; recordCount: number; reason: string | null };
}

const WINDOWS = [7, 30, 90];

export default function PlatformAnalyticsPage() {
  const [days, setDays] = useState(30);
  const [data, setData] = useState<AnalyticsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (window: number) => {
    setLoading(true);
    setError(null);
    try {
      setData(await adminApi<AnalyticsResponse>(`/api/analytics?days=${window}`));
    } catch (caught) {
      setError(caught instanceof AdminApiError ? caught.detail : "Analytics could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load(days);
  }, [load, days]);

  const maxCredits = data ? Math.max(1, ...data.topWorkspaces.map((row) => row.creditsSpent)) : 1;

  return (
    <main className="mx-auto max-w-6xl p-4 sm:p-6 lg:p-8">
      <PanelHeader
        eyebrow="Operations"
        title="Platform analytics"
        description="Aggregates across every workspace. Only figures the database can prove are shown — engagement metrics require live platform APIs."
        action={
          <div className="flex gap-2">
            {WINDOWS.map((window) => (
              <button
                key={window}
                type="button"
                onClick={() => setDays(window)}
                aria-pressed={days === window}
                className={`rounded-lg px-3.5 py-2 text-sm font-medium ${
                  days === window ? "bg-accent text-white" : "border border-white/15 hover:bg-white/10"
                }`}
              >
                {window}d
              </button>
            ))}
          </div>
        }
      />
      {error && <PanelError message={error} onRetry={() => void load(days)} />}

      {loading && !data ? (
        <PanelLoading label="Loading analytics" />
      ) : data ? (
        <>
          <section aria-label="Platform totals" className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <Metric label="Workspaces" value={data.totals.workspaces} hint={`${data.totals.newWorkspaces} new in ${data.windowDays} days`} />
            <Metric label="Client users" value={data.totals.users} />
            <Metric label="Brands" value={data.totals.brands} />
            <Metric label={`Content created (${data.windowDays}d)`} value={data.totals.postsInWindow} highlight />
            <Metric label="Connected social accounts" value={data.totals.connectedAccounts} />
            <Metric
              label="Content records total"
              value={Object.values(data.postsByStatus).reduce((sum, value) => sum + value, 0)}
            />
          </section>

          <div className="mt-10 grid gap-8 xl:grid-cols-2">
            <section aria-labelledby="status-title">
              <h2 id="status-title" className="font-display text-xl font-semibold">
                Content by status
              </h2>
              {Object.keys(data.postsByStatus).length === 0 ? (
                <p className="mt-4 text-sm text-ink-muted">No content exists on the platform yet.</p>
              ) : (
                <DataTable columns={["Status", "Count"]} caption="Content counts by workflow status" minWidth={320}>
                  {Object.entries(data.postsByStatus)
                    .sort(([, left], [, right]) => right - left)
                    .map(([status, count]) => (
                      <tr key={status} className="border-t border-white/10">
                        <th scope="row" className="p-3 font-medium">
                          {status.replace("_", " ")}
                        </th>
                        <td className="p-3 text-ink-muted">{count.toLocaleString()}</td>
                      </tr>
                    ))}
                </DataTable>
              )}
            </section>

            <section aria-labelledby="generation-title">
              <h2 id="generation-title" className="font-display text-xl font-semibold">
                Generation by operation
              </h2>
              {data.generations.length === 0 ? (
                <p className="mt-4 text-sm text-ink-muted">No metered generation in this window.</p>
              ) : (
                <DataTable columns={["Operation", "Requests", "Credits"]} caption="Generation requests by operation" minWidth={420}>
                  {data.generations.map((row) => (
                    <tr key={row.operation} className="border-t border-white/10">
                      <th scope="row" className="p-3 font-medium">
                        {row.operation.replaceAll("_", " ")}
                      </th>
                      <td className="p-3 text-ink-muted">{row.requests.toLocaleString()}</td>
                      <td className="p-3 text-ink-muted">{row.creditsSpent.toLocaleString()}</td>
                    </tr>
                  ))}
                </DataTable>
              )}
            </section>

            <section aria-labelledby="plans-title">
              <h2 id="plans-title" className="font-display text-xl font-semibold">
                Plan distribution
              </h2>
              {data.planDistribution.length === 0 ? (
                <p className="mt-4 text-sm text-ink-muted">No subscriptions exist yet.</p>
              ) : (
                <DataTable columns={["Plan", "Workspaces"]} caption="Workspaces per plan" minWidth={320}>
                  {data.planDistribution.map((row) => (
                    <tr key={row.plan} className="border-t border-white/10">
                      <th scope="row" className="p-3 font-medium">
                        {row.plan}
                      </th>
                      <td className="p-3 text-ink-muted">{row.workspaces.toLocaleString()}</td>
                    </tr>
                  ))}
                </DataTable>
              )}
            </section>

            <section aria-labelledby="top-title">
              <h2 id="top-title" className="font-display text-xl font-semibold">
                Heaviest workspaces
              </h2>
              {data.topWorkspaces.length === 0 ? (
                <p className="mt-4 text-sm text-ink-muted">No credit spend in this window.</p>
              ) : (
                <ul className="mt-4 space-y-3">
                  {data.topWorkspaces.map((row) => (
                    <li key={row.workspaceId}>
                      <div className="flex items-center justify-between gap-3 text-sm">
                        <span className="truncate font-medium">{row.name}</span>
                        <span className="shrink-0 text-ink-muted">{row.creditsSpent.toLocaleString()} credits</span>
                      </div>
                      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/10">
                        <div
                          className="h-full rounded-full bg-accent"
                          style={{ width: `${Math.round((row.creditsSpent / maxCredits) * 100)}%` }}
                        />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          <section aria-labelledby="engagement-title" className="mt-10 rounded-xl border border-dashed border-white/15 bg-white/[0.02] p-6">
            <h2 id="engagement-title" className="font-display text-lg font-semibold">
              Engagement metrics
            </h2>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-ink-muted">
              {data.engagement.available
                ? `${data.engagement.recordCount.toLocaleString()} analytics records have been ingested.`
                : data.engagement.reason}
            </p>
          </section>
        </>
      ) : null}
    </main>
  );
}
