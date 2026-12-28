"use client";

import { useCallback, useEffect, useState } from "react";
import { AdminApiError, adminApi } from "@/lib/client-api";
import { DataTable, Metric, PanelError, PanelHeader, PanelLoading, StatusPill } from "@/components/Panel";

interface Check {
  name: string;
  status: "OK" | "DEGRADED" | "DOWN" | "NOT_CONFIGURED";
  detail: string;
  latencyMs?: number;
}

interface ProviderRow {
  id: string;
  name: string;
  isActive: boolean;
  priority: number;
  capabilities: string[];
  apiKeyEnvVar: string | null;
  credentialPresent: boolean;
  requests: number;
  errors: number;
  timeouts: number;
  avgLatencyMs: number | null;
  hasHealthData: boolean;
}

interface HealthResponse {
  checkedAt: string;
  checks: Check[];
  deadLetterJobs: number;
  providers: ProviderRow[];
  credentials: {
    key: string;
    label: string;
    category: string;
    lastTestedAt: string | null;
    lastTestOk: boolean | null;
    lastTestError: string | null;
  }[];
}

function checkTone(status: Check["status"]) {
  if (status === "OK") return "ok" as const;
  if (status === "DEGRADED") return "warn" as const;
  if (status === "DOWN") return "bad" as const;
  return "muted" as const;
}

export default function HealthPage() {
  const [data, setData] = useState<HealthResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setData(await adminApi<HealthResponse>("/api/health-report"));
    } catch (caught) {
      setError(caught instanceof AdminApiError ? caught.detail : "Health could not be checked.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <main className="mx-auto max-w-6xl p-4 sm:p-6 lg:p-8">
      <PanelHeader
        eyebrow="AI platform"
        title="System health"
        description="Every dependency below is actually probed when this page loads. Nothing is assumed healthy; anything that cannot be probed says so."
        action={
          <button
            type="button"
            onClick={() => void load()}
            className="rounded-lg border border-white/15 px-4 py-2.5 text-sm font-medium hover:bg-white/10"
          >
            Re-check now
          </button>
        }
      />
      {error && <PanelError message={error} onRetry={() => void load()} />}

      {loading ? (
        <PanelLoading label="Probing dependencies" />
      ) : data ? (
        <>
          <section aria-label="Dependency checks" className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {data.checks.map((check) => (
              <article key={check.name} className="card-surface p-5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold">{check.name}</p>
                  <StatusPill value={check.status.replace("_", " ")} tone={checkTone(check.status)} />
                </div>
                <p className="mt-2 text-xs leading-5 text-ink-muted">{check.detail}</p>
                {typeof check.latencyMs === "number" && (
                  <p className="mt-2 font-mono text-xs text-ink-muted">{check.latencyMs} ms</p>
                )}
              </article>
            ))}
          </section>

          {data.deadLetterJobs > 0 && (
            <div role="alert" className="mt-6 rounded-lg border border-error/30 bg-error/10 p-4 text-sm text-red-200">
              {data.deadLetterJobs} job{data.deadLetterJobs === 1 ? " has" : "s have"} exhausted every retry and moved to the dead-letter
              state. Review them on the Jobs screen.
            </div>
          )}

          <section aria-labelledby="providers-title" className="mt-10">
            <h2 id="providers-title" className="font-display text-xl font-semibold">
              AI providers
            </h2>
            <p className="mt-2 text-sm text-ink-muted">
              Credential column reports whether the named environment variable is present. Key values are never read into this page.
            </p>
            <DataTable
              columns={["Provider", "Active", "Credential", "Requests", "Errors", "Timeouts", "Avg latency"]}
              caption="Provider configuration and recorded health"
              minWidth={860}
            >
              {data.providers.map((provider) => (
                <tr key={provider.id} className="border-t border-white/10">
                  <th scope="row" className="p-3 font-medium">
                    {provider.name}
                    <span className="mt-0.5 block text-xs font-normal text-ink-muted">
                      priority {provider.priority} · {provider.capabilities.join(", ") || "no capabilities"}
                    </span>
                  </th>
                  <td className="p-3">
                    <StatusPill value={provider.isActive ? "Active" : "Inactive"} tone={provider.isActive ? "ok" : "muted"} />
                  </td>
                  <td className="p-3">
                    {provider.apiKeyEnvVar ? (
                      <StatusPill
                        value={provider.credentialPresent ? "Present" : "Missing"}
                        tone={provider.credentialPresent ? "ok" : "bad"}
                      />
                    ) : (
                      <StatusPill value="Not required" tone="muted" />
                    )}
                  </td>
                  <td className="p-3 text-ink-muted">{provider.hasHealthData ? provider.requests.toLocaleString() : "—"}</td>
                  <td className="p-3 text-ink-muted">{provider.hasHealthData ? provider.errors.toLocaleString() : "—"}</td>
                  <td className="p-3 text-ink-muted">{provider.hasHealthData ? provider.timeouts.toLocaleString() : "—"}</td>
                  <td className="p-3 text-ink-muted">{provider.avgLatencyMs === null ? "—" : `${provider.avgLatencyMs} ms`}</td>
                </tr>
              ))}
            </DataTable>
            {data.providers.every((provider) => !provider.hasHealthData) && (
              <p className="mt-3 text-xs text-ink-muted">
                No provider health windows have been recorded yet, so request and latency columns show no data rather than zeros that
                could be mistaken for success.
              </p>
            )}
          </section>

          <section aria-labelledby="credentials-title" className="mt-10">
            <h2 id="credentials-title" className="font-display text-xl font-semibold">
              Integration credentials
            </h2>
            <DataTable columns={["Integration", "Category", "Last tested", "Result"]} caption="Integration credential test history" minWidth={720}>
              {data.credentials.map((credential) => (
                <tr key={credential.key} className="border-t border-white/10">
                  <th scope="row" className="p-3 font-medium">
                    {credential.label}
                    <span className="mt-0.5 block font-mono text-xs font-normal text-ink-muted">{credential.key}</span>
                  </th>
                  <td className="p-3 text-ink-muted">{credential.category}</td>
                  <td className="p-3 text-ink-muted">
                    {credential.lastTestedAt ? new Date(credential.lastTestedAt).toLocaleString() : "Never"}
                  </td>
                  <td className="p-3">
                    {credential.lastTestOk === null ? (
                      <StatusPill value="Untested" tone="muted" />
                    ) : credential.lastTestOk ? (
                      <StatusPill value="Passed" tone="ok" />
                    ) : (
                      <span className="text-xs text-red-300">{credential.lastTestError ?? "Failed"}</span>
                    )}
                  </td>
                </tr>
              ))}
            </DataTable>
            {data.credentials.length === 0 && (
              <p className="mt-3 text-sm text-ink-muted">No integrations are registered in this deployment.</p>
            )}
          </section>
        </>
      ) : null}
    </main>
  );
}
