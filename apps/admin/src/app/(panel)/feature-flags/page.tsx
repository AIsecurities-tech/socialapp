"use client";

import { useCallback, useEffect, useState } from "react";
import { AdminApiError, adminApi } from "@/lib/client-api";
import { Metric, PanelError, PanelHeader, PanelLoading, PanelNotice } from "@/components/Panel";

interface Flag {
  key: string;
  description: string;
  offBehaviour: string;
  isEnabled: boolean;
  workspaceIds: string[];
  inRegistry: boolean;
  updatedAt: string;
  updatedBy: string | null;
}

export default function FeatureFlagsPage() {
  const [flags, setFlags] = useState<Flag[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ message: string; tone: "success" | "error" } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await adminApi<{ flags: Flag[] }>("/api/feature-flags");
      setFlags(data.flags);
    } catch (caught) {
      setError(caught instanceof AdminApiError ? caught.detail : "Feature flags could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function toggle(flag: Flag) {
    setBusy(flag.key);
    setNotice(null);
    try {
      await adminApi("/api/feature-flags", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key: flag.key, isEnabled: !flag.isEnabled }),
      });
      setNotice({ message: `${flag.key} is now ${flag.isEnabled ? "off" : "on"}.`, tone: "success" });
      await load();
    } catch (caught) {
      setNotice({
        message: caught instanceof AdminApiError ? caught.detail : "The flag could not be updated.",
        tone: "error",
      });
    } finally {
      setBusy(null);
    }
  }

  const enabled = flags.filter((flag) => flag.isEnabled).length;

  return (
    <main className="mx-auto max-w-6xl p-4 sm:p-6 lg:p-8">
      <PanelHeader
        eyebrow="Platform"
        title="Feature flags"
        description="Capability switches read at runtime. A flag that does not exist is treated as off, so deleting a row can never accidentally enable something."
      />
      {notice && <PanelNotice message={notice.message} tone={notice.tone} />}
      {error && <PanelError message={error} onRetry={() => void load()} />}

      {loading ? (
        <PanelLoading label="Loading feature flags" />
      ) : (
        <>
          <section aria-label="Flag summary" className="mt-8 grid gap-4 sm:grid-cols-3">
            <Metric label="Flags defined" value={flags.length} />
            <Metric label="Currently on" value={enabled} highlight />
            <Metric label="Currently off" value={flags.length - enabled} />
          </section>

          <ul className="mt-8 space-y-3">
            {flags.map((flag) => (
              <li key={flag.key} className="card-surface p-5">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <code className="rounded bg-white/10 px-2 py-0.5 text-sm font-semibold">{flag.key}</code>
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                          flag.isEnabled ? "bg-success/15 text-emerald-300" : "bg-white/10 text-ink-muted"
                        }`}
                      >
                        {flag.isEnabled ? "On" : "Off"}
                      </span>
                      {!flag.inRegistry && (
                        <span className="rounded-full bg-warning/15 px-2.5 py-1 text-xs font-semibold text-amber-300">
                          Not in registry
                        </span>
                      )}
                    </div>
                    <p className="mt-2 text-sm leading-6 text-ink-muted">{flag.description}</p>
                    <p className="mt-1.5 text-xs leading-5 text-ink-muted">
                      <span className="font-semibold">When off:</span> {flag.offBehaviour}
                    </p>
                    {flag.workspaceIds.length > 0 && (
                      <p className="mt-1.5 text-xs text-ink-muted">
                        Scoped to {flag.workspaceIds.length} workspace{flag.workspaceIds.length === 1 ? "" : "s"}.
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => void toggle(flag)}
                    disabled={busy === flag.key}
                    aria-pressed={flag.isEnabled}
                    className="shrink-0 rounded-lg border border-white/15 px-4 py-2.5 text-sm font-medium hover:bg-white/10 disabled:opacity-55"
                  >
                    {busy === flag.key ? "Saving…" : flag.isEnabled ? "Turn off" : "Turn on"}
                  </button>
                </div>
              </li>
            ))}
          </ul>

          <p className="mt-6 text-xs leading-5 text-ink-muted">
            Changing a flag requires super administrator access and writes an audit entry recording who changed it.
          </p>
        </>
      )}
    </main>
  );
}
