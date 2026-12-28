"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { VerifiedBadge } from "@socialapp/design-system";
import { adminApi } from "@/lib/client-api";

interface Integration { key: string; label: string; category: string; isConfigured: boolean; isDatabaseConfigured: boolean; testSupported: boolean; lastTestedAt: string | null; lastTestOk: boolean | null; lastTestError: string | null }
const CATEGORY_LABELS: Record<string, string> = { AI_PROVIDER: "AI providers", PAYMENTS: "Payments", STORAGE: "Storage", SOCIAL_OAUTH: "Social OAuth", COMMUNICATION: "Communication" };

export default function IntegrationsPage() {
  const [items, setItems] = useState<Integration[]>([]);
  const [canManage, setCanManage] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [testing, setTesting] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<Record<string, string>>({});
  
  const [manageKeyOpen, setManageKeyOpen] = useState<string | null>(null);
  const [manageKeyValue, setManageKeyValue] = useState<string>("");
  const [savingKey, setSavingKey] = useState(false);

  const grouped = useMemo(() => items.reduce<Record<string, Integration[]>>((result, item) => { (result[item.category] ??= []).push(item); return result; }, {}), [items]);

  const load = useCallback(async () => {
    setLoading(true); setError(null);
    try {
      const [integrationData, sessionData] = await Promise.all([adminApi<{ integrations: Integration[] }>("/api/integrations"), adminApi<{ admin: { role: string } }>("/api/auth/me")]);
      setItems(integrationData.integrations); setCanManage(sessionData.admin.role === "SUPER_ADMIN");
    } catch (caught) { setError(caught instanceof Error ? caught.message : "Integrations could not be loaded."); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { void load(); }, [load]);

  async function testConnection(item: Integration) {
    setTesting(item.key); setError(null);
    try {
      const result = await adminApi<{ ok: boolean; latencyMs?: number; error?: string }>(`/api/integrations/${encodeURIComponent(item.key)}/test`, { method: "POST" });
      setActionMessage((current) => ({ ...current, [item.key]: result.ok ? `Verified in ${result.latencyMs ?? 0}ms` : result.error ?? "Test failed" }));
      await load();
    } catch (caught) { setActionMessage((current) => ({ ...current, [item.key]: caught instanceof Error ? caught.message : "Test failed safely." })); }
    finally { setTesting(null); }
  }

  async function saveKey() {
    if (!manageKeyOpen) return;
    setSavingKey(true);
    try {
      await adminApi(`/api/integrations/${encodeURIComponent(manageKeyOpen)}`, { method: "PUT", body: JSON.stringify({ value: manageKeyValue }) });
      await load();
      setManageKeyOpen(null);
      setManageKeyValue("");
    } catch (caught) {
      alert(caught instanceof Error ? caught.message : "Failed to save key");
    } finally {
      setSavingKey(false);
    }
  }

  return <main className="mx-auto max-w-6xl p-4 sm:p-6 lg:p-8"><header><p className="text-sm font-medium text-primary-500">AI platform</p><h1 className="mt-1 font-display text-3xl font-semibold">API management</h1><p className="mt-2 max-w-3xl text-sm leading-6 text-ink-muted">Configuration presence and supported live checks. A configured value is never labelled verified until its adapter reaches the service successfully.</p>{!canManage && !loading && <p className="mt-3 text-xs text-warning">Read-only access. Live tests require SUPER_ADMIN.</p>}</header>
    {error && <div role="alert" className="mt-6 rounded-lg border border-error/30 bg-error/10 p-4 text-sm text-red-200">{error}<button type="button" onClick={() => void load()} className="ml-3 font-semibold underline">Retry</button></div>}
    {loading ? <div className="mt-8 h-48 animate-pulse rounded-xl bg-white/5" aria-label="Loading integrations" /> : Object.entries(grouped).map(([category, rows]) => <section key={category} className="mt-8" aria-labelledby={`category-${category}`}><h2 id={`category-${category}`} className="font-display text-lg font-semibold">{CATEGORY_LABELS[category] ?? category}</h2><div className="mt-3 overflow-x-auto rounded-xl border border-white/10"><table className="min-w-[820px] w-full text-left text-sm"><caption className="sr-only">{CATEGORY_LABELS[category] ?? category} configuration</caption><thead className="bg-white/5 text-xs text-ink-muted"><tr><th scope="col" className="p-3">Integration</th><th scope="col" className="p-3">Environment key</th><th scope="col" className="p-3">Configuration</th><th scope="col" className="p-3">Verification</th><th scope="col" className="p-3 w-48">Action</th></tr></thead><tbody>{rows.map((item) => <tr key={item.key} className="border-t border-white/10 align-top"><td className="p-3 font-medium">{item.label}</td><td className="p-3 font-mono text-xs text-ink-muted">{item.key}</td><td className="p-3"><span className={`rounded-full px-2 py-1 text-xs font-medium ${item.isConfigured ? "bg-success/15 text-green-300" : "bg-white/10 text-ink-muted"}`}>{item.isConfigured ? (item.isDatabaseConfigured ? "Database" : "Env Var") : "Absent"}</span></td><td className="p-3">{item.lastTestOk === true ? <VerifiedBadge label="Live check verified" className="border-green-400/30 bg-success/15 text-green-200" /> : <span className="text-xs text-ink-muted">{item.lastTestedAt ? `${item.lastTestOk === false ? "Failed" : "Not testable"} · ${new Date(item.lastTestedAt).toLocaleString()}` : "Never checked"}</span>}{item.lastTestError && <p className="mt-1 max-w-64 text-xs text-warning">{item.lastTestError}</p>}{actionMessage[item.key] && <p aria-live="polite" className="mt-1 text-xs text-ink-muted">{actionMessage[item.key]}</p>}</td><td className="p-3"><div className="flex gap-2"><button type="button" disabled={!canManage || !item.isConfigured || !item.testSupported || testing === item.key} onClick={() => void testConnection(item)} className="rounded-lg border border-white/15 px-3 py-1.5 text-xs hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-40">{!item.testSupported ? "No live test" : testing === item.key ? "Testing…" : "Run test"}</button> <button type="button" disabled={!canManage} onClick={() => { setManageKeyOpen(item.key); setManageKeyValue(""); }} className="rounded-lg border border-white/15 px-3 py-1.5 text-xs hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-40">Manage</button></div></td></tr>)}</tbody></table></div></section>)}
    {!loading && items.length === 0 && !error && <div className="mt-8 rounded-xl border border-white/10 p-8 text-center text-sm text-ink-muted">No integration definitions.</div>}
    <p className="mt-8 text-xs leading-5 text-ink-muted">API Keys can now be safely managed through the database override feature. Click &quot;Manage&quot; on any integration to input your key directly from the admin panel.</p>

    {manageKeyOpen && (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
        <div className="w-full max-w-md rounded-xl bg-surface p-6 shadow-2xl border border-white/10">
          <h3 className="font-display text-xl font-semibold">Manage Key: {manageKeyOpen}</h3>
          <p className="mt-2 text-sm text-ink-muted">Enter the new API key below. This will be stored securely in the database and override the environment variable. Leave blank to clear and fallback to .env.</p>
          <div className="mt-4">
            <input type="text" className="w-full rounded-md border border-white/15 bg-white/5 p-2 text-sm focus:border-primary-500 focus:outline-none" value={manageKeyValue} onChange={(e) => setManageKeyValue(e.target.value)} placeholder="Secret Key..." autoFocus />
          </div>
          <div className="mt-6 flex justify-end gap-3">
            <button type="button" onClick={() => setManageKeyOpen(null)} className="rounded-md px-4 py-2 text-sm font-medium hover:bg-white/5">Cancel</button>
            <button type="button" onClick={() => void saveKey()} disabled={savingKey} className="rounded-md bg-primary-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-primary-500 disabled:opacity-50">{savingKey ? "Saving..." : "Save Key"}</button>
          </div>
        </div>
      </div>
    )}
  </main>;
}
