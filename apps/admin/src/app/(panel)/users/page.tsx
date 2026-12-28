"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { adminApi } from "@/lib/client-api";

interface Workspace { id: string; name: string; role: string; isSuspended: boolean; plan: string; brands: string[] }
interface UserRow { id: string; email: string; name: string | null; isDisabled: boolean; mustResetPassword: boolean; createdAt: string; workspaces: Workspace[] }

export default function AdminUsersPage() {
  const [users, setUsers] = useState<UserRow[]>([]);
  const [query, setQuery] = useState("");
  const [appliedQuery, setAppliedQuery] = useState("");
  const [total, setTotal] = useState(0);
  const [truncated, setTruncated] = useState(false);
  const [canManage, setCanManage] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [action, setAction] = useState<string | null>(null);

  const load = useCallback(async (search = appliedQuery) => {
    setLoading(true); setError(null);
    try {
      const [userData, sessionData] = await Promise.all([
        adminApi<{ users: UserRow[]; total: number; truncated: boolean }>(`/api/users?q=${encodeURIComponent(search)}`),
        adminApi<{ admin: { role: string } }>("/api/auth/me"),
      ]);
      setUsers(userData.users); setTotal(userData.total); setTruncated(userData.truncated); setCanManage(sessionData.admin.role === "SUPER_ADMIN");
    } catch (caught) { setError(caught instanceof Error ? caught.message : "Users could not be loaded."); }
    finally { setLoading(false); }
  }, [appliedQuery]);
  useEffect(() => { void load(""); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function search(event: FormEvent) { event.preventDefault(); const next = query.trim(); setAppliedQuery(next); await load(next); }

  async function toggleDisable(user: UserRow) {
    if (!canManage || !window.confirm(`${user.isDisabled ? "Enable" : "Disable"} ${user.email}?`)) return;
    setAction(`user:${user.id}`); setError(null); setSuccess(null);
    try { await adminApi(`/api/users/${user.id}/disable`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ disabled: !user.isDisabled }) }); setSuccess(`${user.email} was ${user.isDisabled ? "enabled" : "disabled"}.`); await load(); }
    catch (caught) { setError(caught instanceof Error ? caught.message : "Account state could not be changed."); }
    finally { setAction(null); }
  }

  async function toggleSuspend(user: UserRow, workspace: Workspace) {
    if (!canManage || !window.confirm(`${workspace.isSuspended ? "Resume" : "Suspend"} workspace ${workspace.name}?`)) return;
    setAction(`workspace:${workspace.id}`); setError(null); setSuccess(null);
    try { await adminApi(`/api/users/${user.id}/suspend`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ workspaceId: workspace.id, suspended: !workspace.isSuspended }) }); setSuccess(`${workspace.name} was ${workspace.isSuspended ? "resumed" : "suspended"}.`); await load(); }
    catch (caught) { setError(caught instanceof Error ? caught.message : "Workspace state could not be changed."); }
    finally { setAction(null); }
  }

  return <main className="mx-auto max-w-6xl p-4 sm:p-6 lg:p-8"><header><p className="text-sm font-medium text-primary-500">Operations</p><h1 className="mt-1 font-display text-3xl font-semibold">Users and workspaces</h1><p className="mt-2 text-sm text-ink-muted">Search customer accounts and perform audited support actions. Password reset and session revocation remain unavailable until secure delivery and revocable sessions exist.</p>{!canManage && !loading && <p className="mt-3 text-xs text-warning">Read-only access. Account and workspace changes require SUPER_ADMIN.</p>}</header>
    <form onSubmit={search} className="mt-6 flex flex-col gap-2 sm:flex-row"><label htmlFor="user-search" className="sr-only">Search users</label><input id="user-search" className="field w-full sm:max-w-sm" placeholder="Search email or name" value={query} onChange={(event) => setQuery(event.target.value)} /><button type="submit" disabled={loading} className="rounded-lg border border-white/15 px-4 py-2 text-sm font-medium hover:bg-white/5 disabled:opacity-50">Search</button></form>
    {error && <div role="alert" className="mt-5 rounded-lg border border-error/30 bg-error/10 p-4 text-sm text-red-200">{error}<button type="button" onClick={() => void load()} className="ml-3 font-semibold underline">Retry</button></div>}{success && <div role="status" className="mt-5 rounded-lg border border-success/30 bg-success/10 p-4 text-sm text-green-200">{success}</div>}
    <div className="mt-6 flex items-center justify-between text-xs text-ink-muted"><span>{total.toLocaleString()} matching users</span>{truncated && <span>Showing newest 100</span>}</div>
    {loading ? <div className="mt-4 h-48 animate-pulse rounded-xl bg-white/5" aria-label="Loading users" /> : <div className="mt-4 space-y-4">{users.map((user) => <article key={user.id} className="rounded-xl border border-white/10 bg-white/5 p-4 sm:p-5"><div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between"><div className="min-w-0"><h2 className="truncate font-semibold">{user.name ?? "Unnamed user"}</h2><p className="mt-1 break-all text-sm text-ink-muted">{user.email}</p><p className="mt-1 text-xs text-ink-muted">Created {new Date(user.createdAt).toLocaleDateString()}</p>{user.mustResetPassword && <p className="mt-2 text-xs font-medium text-warning">Password reset pending</p>}</div><div className="flex flex-wrap gap-2"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${user.isDisabled ? "bg-error/15 text-red-300" : "bg-success/15 text-green-300"}`}>{user.isDisabled ? "Disabled" : "Active"}</span><button type="button" disabled={!canManage || action === `user:${user.id}`} onClick={() => void toggleDisable(user)} className="rounded-lg border border-white/15 px-3 py-1.5 text-xs hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-40">{action === `user:${user.id}` ? "Updating…" : user.isDisabled ? "Enable account" : "Disable account"}</button><button type="button" disabled title="Requires secure reset delivery and session revocation" className="rounded-lg border border-white/10 px-3 py-1.5 text-xs text-ink-muted opacity-50">Reset unavailable</button></div></div>
      <div className="mt-4 space-y-2">{user.workspaces.map((workspace) => <div key={workspace.id} className="flex flex-col gap-3 rounded-lg border border-white/10 bg-black/15 p-3 text-xs sm:flex-row sm:items-center sm:justify-between"><div><p className="font-medium text-ink">{workspace.name}</p><p className="mt-1 text-ink-muted">{workspace.role} · {workspace.plan} · {workspace.brands.length ? workspace.brands.join(", ") : "No brands"}</p></div><button type="button" disabled={!canManage || action === `workspace:${workspace.id}`} onClick={() => void toggleSuspend(user, workspace)} className={`self-start rounded-lg px-3 py-1.5 font-medium disabled:cursor-not-allowed disabled:opacity-40 sm:self-auto ${workspace.isSuspended ? "bg-error/15 text-red-300" : "border border-white/15 hover:bg-white/5"}`}>{action === `workspace:${workspace.id}` ? "Updating…" : workspace.isSuspended ? "Resume workspace" : "Suspend workspace"}</button></div>)}{user.workspaces.length === 0 && <p className="rounded-lg border border-dashed border-white/10 p-3 text-xs text-ink-muted">No workspaces.</p>}</div></article>)}{users.length === 0 && <div className="rounded-xl border border-white/10 p-8 text-center text-sm text-ink-muted">No users match this search.</div>}</div>}
  </main>;
}
