"use client";

import { useEffect, useState } from "react";

interface Entry {
  operation: string;
  label: string;
  ready: boolean;
  reason: string | null;
  provider?: string | null;
}

/**
 * Warns before a generation attempt that cannot succeed.
 *
 * Renders nothing while loading, nothing on error, and nothing when the
 * requested operation is ready — so a working deployment shows no banner at all.
 */
export function GenerationReadiness({ operation }: { operation: "TEXT_GENERATION" | "IMAGE_GENERATION" | "VIDEO_GENERATION" }) {
  const [entry, setEntry] = useState<Entry | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const response = await fetch("/api/ai/readiness", { cache: "no-store" });
        if (!response.ok) return;
        const payload = (await response.json()) as { readiness: Entry[] };
        if (!active) return;
        setEntry(payload.readiness.find((candidate) => candidate.operation === operation) ?? null);
      } catch {
        // Readiness is advisory; a failed check must not block the page.
      }
    })();
    return () => {
      active = false;
    };
  }, [operation]);

  if (!entry || entry.ready) return null;

  return (
    <div role="status" className="mb-6 rounded-lg border border-warning/30 bg-warning/10 p-4">
      <p className="text-sm font-semibold text-ink">{entry.label} is not available yet</p>
      <p className="mt-1.5 text-sm leading-6 text-ink-muted">{entry.reason}</p>
      <p className="mt-2 text-xs leading-5 text-ink-muted">
        You can still write and save a brief. Requests made now are recorded as configuration failures rather than producing content,
        and no credits are spent.
      </p>
    </div>
  );
}
