"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AuditLogRow } from "@socialapp/design-system";
import { EmptyState, ErrorBlock, LoadingBlock, PageHeader } from "@/components/dashboard/PageShell";

interface Entry {
  id: string;
  action: string;
  actor: string;
  createdAt: string;
  postId: string | null;
}

/** Turns dotted action keys into readable sentences without inventing detail. */
function humanise(action: string): string {
  return action
    .replaceAll(".", " ")
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export default function ActivityPage() {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/audit", { cache: "no-store" });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(typeof payload.error === "string" ? payload.error : "Activity could not be loaded.");
      setEntries(Array.isArray(payload.entries) ? payload.entries : []);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Activity could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const visible = useMemo(() => {
    const needle = filter.trim().toLowerCase();
    if (!needle) return entries;
    return entries.filter(
      (entry) => entry.action.toLowerCase().includes(needle) || entry.actor.toLowerCase().includes(needle)
    );
  }, [entries, filter]);

  return (
    <div>
      <PageHeader
        eyebrow="Home"
        title="Recent activity"
        description="Every recorded action in this workspace, newest first. This is the same audit trail your administrator sees for your account."
      />

      {loading ? (
        <LoadingBlock label="Loading activity" />
      ) : error ? (
        <ErrorBlock message={error} onRetry={() => void load()} />
      ) : entries.length === 0 ? (
        <EmptyState
          title="No activity recorded yet"
          description="Actions such as generating, approving, scheduling, and publishing content are written here as they happen."
        />
      ) : (
        <>
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <label className="flex-1 sm:max-w-xs">
              <span className="sr-only">Filter activity</span>
              <input
                type="search"
                value={filter}
                onChange={(event) => setFilter(event.target.value)}
                placeholder="Filter by action or person"
                className="w-full rounded-lg border border-ink/15 bg-surface-raised px-3 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:border-primary-700 focus:outline-none focus:ring-2 focus:ring-primary-700/25"
              />
            </label>
            <p className="text-sm text-ink-muted" role="status">
              Showing {visible.length} of {entries.length} {entries.length === 1 ? "entry" : "entries"}
            </p>
          </div>

          <div className="card-surface px-5 py-2">
            {visible.length === 0 ? (
              <p className="py-8 text-center text-sm text-ink-muted">Nothing matches that filter.</p>
            ) : (
              visible.map((entry) => (
                <AuditLogRow
                  key={entry.id}
                  action={humanise(entry.action)}
                  actor={entry.actor}
                  timestamp={new Date(entry.createdAt).toLocaleString()}
                  dateTime={entry.createdAt}
                  details={entry.postId ? `Content ${entry.postId}` : undefined}
                />
              ))
            )}
          </div>

          <p className="mt-4 text-xs text-ink-muted">
            The most recent 100 entries are shown. Older history is retained in the database and available on request.
          </p>
        </>
      )}
    </div>
  );
}
