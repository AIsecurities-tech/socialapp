"use client";

import { useCallback, useEffect, useState } from "react";
import { AdminApiError, adminApi } from "@/lib/client-api";
import { DataTable, Metric, PanelError, PanelHeader, PanelLoading, PanelNotice, StatusPill } from "@/components/Panel";

interface Admin {
  id: string;
  email: string;
  name: string | null;
  role: "ADMIN" | "SUPER_ADMIN";
  isDisabled: boolean;
  lastLoginAt: string | null;
  createdAt: string;
}

export default function AdministratorsPage() {
  const [admins, setAdmins] = useState<Admin[]>([]);
  const [superAdminCount, setSuperAdminCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ message: string; tone: "success" | "error" } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await adminApi<{ admins: Admin[]; superAdminCount: number }>("/api/admins");
      setAdmins(data.admins);
      setSuperAdminCount(data.superAdminCount);
    } catch (caught) {
      setError(caught instanceof AdminApiError ? caught.detail : "Administrators could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function update(admin: Admin, body: { isDisabled?: boolean; role?: Admin["role"] }) {
    setBusy(admin.id);
    setNotice(null);
    try {
      await adminApi("/api/admins", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: admin.id, ...body }),
      });
      setNotice({ message: `${admin.email} updated.`, tone: "success" });
      await load();
    } catch (caught) {
      setNotice({ message: caught instanceof AdminApiError ? caught.detail : "The administrator could not be updated.", tone: "error" });
    } finally {
      setBusy(null);
    }
  }

  return (
    <main className="mx-auto max-w-5xl p-4 sm:p-6 lg:p-8">
      <PanelHeader
        eyebrow="Platform"
        title="Administrators"
        description="Panel accounts and their roles. Two guards always apply: you cannot change your own access, and the last enabled super administrator cannot be removed."
      />
      {notice && <PanelNotice message={notice.message} tone={notice.tone} />}
      {error && <PanelError message={error} onRetry={() => void load()} />}

      {loading ? (
        <PanelLoading label="Loading administrators" />
      ) : (
        <>
          <section aria-label="Administrator summary" className="mt-8 grid gap-4 sm:grid-cols-3">
            <Metric label="Accounts" value={admins.length} />
            <Metric label="Enabled super administrators" value={superAdminCount} highlight />
            <Metric label="Disabled" value={admins.filter((admin) => admin.isDisabled).length} />
          </section>

          <DataTable columns={["Administrator", "Role", "Status", "Last sign-in", ""]} caption="Administrator accounts" minWidth={820}>
            {admins.map((admin) => (
              <tr key={admin.id} className="border-t border-white/10">
                <th scope="row" className="p-3 font-medium">
                  {admin.name ?? admin.email}
                  {admin.name && <span className="mt-0.5 block text-xs font-normal text-ink-muted">{admin.email}</span>}
                </th>
                <td className="p-3">
                  <StatusPill value={admin.role.replace("_", " ")} tone={admin.role === "SUPER_ADMIN" ? "ok" : "muted"} />
                </td>
                <td className="p-3">
                  <StatusPill value={admin.isDisabled ? "Disabled" : "Enabled"} tone={admin.isDisabled ? "bad" : "ok"} />
                </td>
                <td className="p-3 text-ink-muted">
                  {admin.lastLoginAt ? new Date(admin.lastLoginAt).toLocaleString() : "Never"}
                </td>
                <td className="p-3">
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => void update(admin, { isDisabled: !admin.isDisabled })}
                      disabled={busy === admin.id}
                      className="rounded-lg border border-white/15 px-3 py-1.5 text-xs font-medium hover:bg-white/10 disabled:opacity-55"
                    >
                      {admin.isDisabled ? "Enable" : "Disable"}
                    </button>
                    <button
                      type="button"
                      onClick={() => void update(admin, { role: admin.role === "SUPER_ADMIN" ? "ADMIN" : "SUPER_ADMIN" })}
                      disabled={busy === admin.id}
                      className="rounded-lg border border-white/15 px-3 py-1.5 text-xs font-medium hover:bg-white/10 disabled:opacity-55"
                    >
                      {admin.role === "SUPER_ADMIN" ? "Make admin" : "Make super admin"}
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </DataTable>

          <p className="mt-4 text-xs leading-5 text-ink-muted">
            New administrator accounts are created by the seed script or directly in the database. There is no invitation flow here
            because this deployment cannot send email.
          </p>
        </>
      )}
    </main>
  );
}
