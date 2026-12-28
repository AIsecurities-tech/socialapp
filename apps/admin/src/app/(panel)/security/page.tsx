"use client";

import { useCallback, useEffect, useState } from "react";
import { AdminApiError, adminApi } from "@/lib/client-api";
import { DataTable, Metric, PanelError, PanelHeader, PanelLoading, StatusPill } from "@/components/Panel";

interface Posture {
  control: string;
  status: "ENFORCED" | "PARTIAL" | "NOT_ENFORCED";
  detail: string;
}

interface SecurityResponse {
  checkedAt: string;
  environment: string;
  posture: Posture[];
  summary: { enforced: number; partial: number; notEnforced: number };
  accounts: {
    disabledUsers: number;
    suspendedWorkspaces: number;
    disabledAdmins: number;
    superAdmins: number;
    outstandingResetTokens: number;
    recentAdminActions: number;
  };
}

export default function SecurityPage() {
  const [data, setData] = useState<SecurityResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setData(await adminApi<SecurityResponse>("/api/security"));
    } catch (caught) {
      setError(caught instanceof AdminApiError ? caught.detail : "Security posture could not be loaded.");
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
        eyebrow="Platform"
        title="Security settings"
        description="What this running deployment actually enforces. Controls that are not implemented are listed as such rather than left out, so no gap is hidden."
        action={
          <button
            type="button"
            onClick={() => void load()}
            className="rounded-lg border border-white/15 px-4 py-2.5 text-sm font-medium hover:bg-white/10"
          >
            Re-check
          </button>
        }
      />
      {error && <PanelError message={error} onRetry={() => void load()} />}

      {loading ? (
        <PanelLoading label="Checking security posture" />
      ) : data ? (
        <>
          <section aria-label="Posture summary" className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Metric label="Enforced" value={data.summary.enforced} highlight />
            <Metric label="Partial" value={data.summary.partial} />
            <Metric label="Not enforced" value={data.summary.notEnforced} />
            <Metric label="Environment" value={data.environment} hint={`Checked ${new Date(data.checkedAt).toLocaleTimeString()}`} />
          </section>

          <section aria-labelledby="controls-title" className="mt-10">
            <h2 id="controls-title" className="font-display text-xl font-semibold">
              Controls
            </h2>
            <DataTable columns={["Control", "Status", "What the code does"]} caption="Security controls and their enforcement status" minWidth={720}>
              {data.posture.map((row) => (
                <tr key={row.control} className="border-t border-white/10 align-top">
                  <th scope="row" className="p-3 font-medium">
                    {row.control}
                  </th>
                  <td className="p-3">
                    <StatusPill
                      value={row.status.replace("_", " ")}
                      tone={row.status === "ENFORCED" ? "ok" : row.status === "PARTIAL" ? "warn" : "bad"}
                    />
                  </td>
                  <td className="p-3 text-ink-muted">{row.detail}</td>
                </tr>
              ))}
            </DataTable>
          </section>

          <section aria-labelledby="accounts-title" className="mt-10">
            <h2 id="accounts-title" className="font-display text-xl font-semibold">
              Account state
            </h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              <Metric label="Enabled super administrators" value={data.accounts.superAdmins} />
              <Metric label="Disabled administrators" value={data.accounts.disabledAdmins} />
              <Metric label="Disabled client users" value={data.accounts.disabledUsers} />
              <Metric label="Suspended workspaces" value={data.accounts.suspendedWorkspaces} />
              <Metric
                label="Live password reset tokens"
                value={data.accounts.outstandingResetTokens}
                hint="Unused and not yet expired"
              />
              <Metric label="Admin actions (7 days)" value={data.accounts.recentAdminActions} />
            </div>
          </section>
        </>
      ) : null}
    </main>
  );
}
