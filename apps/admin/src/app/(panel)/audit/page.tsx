"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { AuditLogRow } from "@socialapp/design-system";
import { adminApi } from "@/lib/client-api";

interface AuditEvent { id: string; action: string; metadata: Record<string, unknown> | null; createdAt: string; workspaceId: string | null }

export default function AuditPage() {
  const [events, setEvents] = useState<AuditEvent[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [truncated, setTruncated] = useState(false);
  const load = useCallback(async (action = "") => { setLoading(true); setError(null); try { const data = await adminApi<{ logs: AuditEvent[]; truncated: boolean }>(`/api/audit?action=${encodeURIComponent(action)}`); setEvents(data.logs); setTruncated(data.truncated); } catch (caught) { setError(caught instanceof Error ? caught.message : "Audit events could not be loaded."); } finally { setLoading(false); } }, []);
  useEffect(() => { void load(); }, [load]);
  async function search(event: FormEvent) { event.preventDefault(); await load(query.trim()); }

  return <main className="mx-auto max-w-5xl p-4 sm:p-6 lg:p-8"><header><p className="text-sm font-medium text-primary-500">Operations</p><h1 className="mt-1 font-display text-3xl font-semibold">Audit log</h1><p className="mt-2 text-sm text-ink-muted">Recent administrator actions with redacted metadata. Passwords, tokens, credentials, and raw request bodies are never recorded here.</p></header><form onSubmit={search} className="mt-6 flex flex-col gap-2 sm:flex-row"><label htmlFor="audit-search" className="sr-only">Filter by action</label><input id="audit-search" className="field sm:max-w-sm" placeholder="Filter action, e.g. PROVIDER" value={query} onChange={(event) => setQuery(event.target.value)} /><button type="submit" disabled={loading} className="rounded-lg border border-white/15 px-4 py-2 text-sm hover:bg-white/5 disabled:opacity-50">Filter</button></form>
    {error && <div role="alert" className="mt-5 rounded-lg border border-error/30 bg-error/10 p-4 text-sm text-red-200">{error}</div>}{truncated && <p className="mt-4 text-xs text-warning">Showing the latest 200 matching events.</p>}
    {loading ? <div className="mt-6 h-48 animate-pulse rounded-xl bg-white/5" aria-label="Loading audit events" /> : <section className="card-surface mt-6 px-4 sm:px-5" aria-label="Administrator audit events">{events.map((event) => { const metadata = event.metadata ?? {}; const actor = typeof metadata.adminEmail === "string" ? metadata.adminEmail : "system"; const detailEntries = Object.entries(metadata).filter(([key]) => !["adminUserId", "adminEmail", "adminRole"].includes(key)).slice(0, 4); const details = detailEntries.map(([key, value]) => `${key}: ${String(value)}`).join(" · "); return <AuditLogRow key={event.id} action={event.action.replaceAll("_", " ").toLowerCase()} actor={actor} timestamp={new Date(event.createdAt).toLocaleString()} dateTime={event.createdAt} details={details || undefined} />; })}{events.length === 0 && <p className="py-10 text-center text-sm text-ink-muted">No matching audit events.</p>}</section>}
  </main>;
}
