"use client";

import { useCallback, useEffect, useState } from "react";
import { AdminApiError, adminApi } from "@/lib/client-api";
import { DataTable, Metric, PanelError, PanelHeader, PanelLoading, PanelNotice, StatusPill } from "@/components/Panel";

interface Workspace {
  id: string;
  name: string;
  isSuspended: boolean;
  plan: string | null;
  planCredits: number | null;
  balance: number;
}

interface Transaction {
  id: string;
  workspaceId: string;
  workspaceName: string;
  amount: number;
  reason: string;
  balanceAfter: number;
  createdAt: string;
}

interface CreditsResponse {
  workspaces: Workspace[];
  transactions: Transaction[];
}

export default function CreditsPage() {
  const [data, setData] = useState<CreditsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ message: string; tone: "success" | "error" } | null>(null);
  const [form, setForm] = useState({ workspaceId: "", amount: "", reason: "" });
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setData(await adminApi<CreditsResponse>("/api/credits"));
    } catch (caught) {
      setError(caught instanceof AdminApiError ? caught.detail : "Credit data could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setNotice(null);
    try {
      await adminApi("/api/credits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workspaceId: form.workspaceId,
          amount: Number(form.amount),
          reason: form.reason.trim(),
        }),
      });
      setNotice({ message: "Adjustment applied and recorded in the ledger.", tone: "success" });
      setForm({ workspaceId: "", amount: "", reason: "" });
      await load();
    } catch (caught) {
      setNotice({ message: caught instanceof AdminApiError ? caught.detail : "The adjustment could not be applied.", tone: "error" });
    } finally {
      setSaving(false);
    }
  }

  const totalOutstanding = data?.workspaces.reduce((sum, workspace) => sum + workspace.balance, 0) ?? 0;

  return (
    <main className="mx-auto max-w-6xl p-4 sm:p-6 lg:p-8">
      <PanelHeader
        eyebrow="Commercial"
        title="Credits"
        description="Balances and the full adjustment ledger. Every adjustment is applied in a serializable transaction, so a concurrent spend cannot corrupt a balance."
      />
      {notice && <PanelNotice message={notice.message} tone={notice.tone} />}
      {error && <PanelError message={error} onRetry={() => void load()} />}

      {loading ? (
        <PanelLoading label="Loading credit data" />
      ) : data ? (
        <>
          <section aria-label="Credit summary" className="mt-8 grid gap-4 sm:grid-cols-3">
            <Metric label="Workspaces" value={data.workspaces.length} />
            <Metric label="Total credits outstanding" value={totalOutstanding} highlight />
            <Metric label="Ledger entries shown" value={data.transactions.length} hint="Most recent 100" />
          </section>

          <section aria-labelledby="adjust-title" className="mt-10">
            <h2 id="adjust-title" className="font-display text-xl font-semibold">
              Apply an adjustment
            </h2>
            <form onSubmit={submit} className="card-surface mt-4 grid gap-4 p-5 sm:grid-cols-[2fr_1fr_2fr_auto] sm:items-end">
              <label className="block">
                <span className="text-sm font-medium">Workspace</span>
                <select
                  required
                  value={form.workspaceId}
                  onChange={(event) => setForm({ ...form, workspaceId: event.target.value })}
                  className="mt-2 w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2.5 text-sm"
                >
                  <option value="">Select a workspace</option>
                  {data.workspaces.map((workspace) => (
                    <option key={workspace.id} value={workspace.id}>
                      {workspace.name} ({workspace.balance})
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="text-sm font-medium">Amount</span>
                <input
                  type="number"
                  required
                  value={form.amount}
                  onChange={(event) => setForm({ ...form, amount: event.target.value })}
                  placeholder="100 or -50"
                  className="mt-2 w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2.5 text-sm"
                />
              </label>
              <label className="block">
                <span className="text-sm font-medium">Reason</span>
                <input
                  type="text"
                  required
                  minLength={3}
                  maxLength={200}
                  value={form.reason}
                  onChange={(event) => setForm({ ...form, reason: event.target.value })}
                  placeholder="Goodwill credit for failed batch"
                  className="mt-2 w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2.5 text-sm"
                />
              </label>
              <button
                type="submit"
                disabled={saving || !form.workspaceId || form.amount === "" || form.reason.trim().length < 3}
                className="h-[42px] rounded-lg bg-accent px-5 text-sm font-semibold text-white hover:brightness-95 disabled:opacity-45"
              >
                {saving ? "Applying…" : "Apply"}
              </button>
            </form>
            <p className="mt-2 text-xs text-ink-muted">
              A negative amount removes credits. An adjustment that would take a balance below zero is rejected.
            </p>
          </section>

          <section aria-labelledby="balances-title" className="mt-10">
            <h2 id="balances-title" className="font-display text-xl font-semibold">
              Balances
            </h2>
            <DataTable columns={["Workspace", "Plan", "Plan allocation", "Current balance", "State"]} caption="Credit balance per workspace" minWidth={760}>
              {data.workspaces.map((workspace) => (
                <tr key={workspace.id} className="border-t border-white/10">
                  <th scope="row" className="p-3 font-medium">
                    {workspace.name}
                  </th>
                  <td className="p-3 text-ink-muted">{workspace.plan ?? "No plan"}</td>
                  <td className="p-3 text-ink-muted">{workspace.planCredits?.toLocaleString() ?? "—"}</td>
                  <td className="p-3 font-semibold">{workspace.balance.toLocaleString()}</td>
                  <td className="p-3">
                    <StatusPill value={workspace.isSuspended ? "Suspended" : "Active"} tone={workspace.isSuspended ? "bad" : "ok"} />
                  </td>
                </tr>
              ))}
            </DataTable>
          </section>

          <section aria-labelledby="ledger-title" className="mt-10">
            <h2 id="ledger-title" className="font-display text-xl font-semibold">
              Ledger
            </h2>
            {data.transactions.length === 0 ? (
              <p className="mt-4 text-sm text-ink-muted">No credit movements have been recorded.</p>
            ) : (
              <DataTable columns={["When", "Workspace", "Reason", "Change", "Balance after"]} caption="Credit transactions" minWidth={760}>
                {data.transactions.map((transaction) => (
                  <tr key={transaction.id} className="border-t border-white/10">
                    <td className="p-3 text-ink-muted">{new Date(transaction.createdAt).toLocaleString()}</td>
                    <th scope="row" className="p-3 font-medium">
                      {transaction.workspaceName}
                    </th>
                    <td className="p-3 text-ink-muted">{transaction.reason}</td>
                    <td className={`p-3 font-semibold ${transaction.amount < 0 ? "text-red-300" : "text-emerald-300"}`}>
                      {transaction.amount > 0 ? `+${transaction.amount}` : transaction.amount}
                    </td>
                    <td className="p-3 text-ink-muted">{transaction.balanceAfter.toLocaleString()}</td>
                  </tr>
                ))}
              </DataTable>
            )}
          </section>
        </>
      ) : null}
    </main>
  );
}
