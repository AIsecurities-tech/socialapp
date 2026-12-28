"use client";

import { useCallback, useEffect, useState } from "react";
import { AdminApiError, adminApi } from "@/lib/client-api";
import { DataTable, Metric, PanelEmpty, PanelError, PanelHeader, PanelLoading, PanelNotice, StatusPill } from "@/components/Panel";

interface Job {
  id: string;
  queue: string;
  type: string;
  status: string;
  attempts: number;
  maxAttempts: number;
  error: string | null;
  createdAt: string;
  updatedAt: string;
  workspace: { id: string; name: string } | null;
}

interface JobsResponse {
  jobs: Job[];
  byStatus: Record<string, number>;
  total: number;
  oldestQueuedAt: string | null;
  workerSignal: { lastActivityAt: string | null; note: string };
}

const FILTERS = ["ALL", "QUEUED", "RUNNING", "SUCCESS", "FAILED", "DEAD_LETTER"];

function statusTone(status: string) {
  if (status === "SUCCESS") return "ok" as const;
  if (status === "RUNNING" || status === "QUEUED") return "warn" as const;
  if (status === "FAILED" || status === "DEAD_LETTER") return "bad" as const;
  return "muted" as const;
}

export default function JobsPage() {
  const [filter, setFilter] = useState("ALL");
  const [data, setData] = useState<JobsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ message: string; tone: "success" | "error" } | null>(null);

  const load = useCallback(async (status: string) => {
    setLoading(true);
    setError(null);
    try {
      const query = status === "ALL" ? "" : `?status=${status}`;
      setData(await adminApi<JobsResponse>(`/api/jobs${query}`));
    } catch (caught) {
      setError(caught instanceof AdminApiError ? caught.detail : "Jobs could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load(filter);
  }, [load, filter]);

  async function retry(job: Job) {
    setBusy(job.id);
    setNotice(null);
    try {
      await adminApi("/api/jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: job.id }),
      });
      setNotice({ message: `Job ${job.id} was re-queued.`, tone: "success" });
      await load(filter);
    } catch (caught) {
      setNotice({ message: caught instanceof AdminApiError ? caught.detail : "The job could not be retried.", tone: "error" });
    } finally {
      setBusy(null);
    }
  }

  return (
    <main className="mx-auto max-w-6xl p-4 sm:p-6 lg:p-8">
      <PanelHeader
        eyebrow="Operations"
        title="Background jobs"
        description="The generation and publishing queue. Worker health is inferred from real job movement rather than asserted."
        action={
          <button
            type="button"
            onClick={() => void load(filter)}
            className="rounded-lg border border-white/15 px-4 py-2.5 text-sm font-medium hover:bg-white/10"
          >
            Refresh
          </button>
        }
      />
      {notice && <PanelNotice message={notice.message} tone={notice.tone} />}
      {error && <PanelError message={error} onRetry={() => void load(filter)} />}

      {loading && !data ? (
        <PanelLoading label="Loading jobs" />
      ) : data ? (
        <>
          <section aria-label="Queue summary" className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
            <Metric label="Queued" value={data.byStatus.QUEUED ?? 0} highlight={(data.byStatus.QUEUED ?? 0) > 0} />
            <Metric label="Running" value={data.byStatus.RUNNING ?? 0} />
            <Metric label="Succeeded" value={data.byStatus.SUCCESS ?? 0} />
            <Metric label="Failed" value={data.byStatus.FAILED ?? 0} />
            <Metric label="Dead letter" value={data.byStatus.DEAD_LETTER ?? 0} />
          </section>

          <div className="mt-6 rounded-lg border border-white/10 bg-white/[0.03] p-4 text-sm text-ink-muted">
            <p>
              <span className="font-semibold text-ink">Worker:</span> {data.workerSignal.note}
            </p>
            {data.oldestQueuedAt && (
              <p className="mt-1">
                Oldest queued job was created {new Date(data.oldestQueuedAt).toLocaleString()}.
              </p>
            )}
          </div>

          <div className="mt-6 flex flex-wrap gap-2">
            {FILTERS.map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setFilter(option)}
                aria-pressed={filter === option}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold ${
                  filter === option ? "bg-accent text-white" : "bg-white/10 text-ink-muted hover:bg-white/15"
                }`}
              >
                {option.replace("_", " ")}
              </button>
            ))}
          </div>

          {data.jobs.length === 0 ? (
            <PanelEmpty
              title="No jobs match this filter"
              description="Jobs appear here as soon as a client queues a generation or a publish attempt."
            />
          ) : (
            <DataTable
              columns={["Job", "Workspace", "Status", "Attempts", "Created", "Error", ""]}
              caption="Recent background jobs"
              minWidth={980}
            >
              {data.jobs.map((job) => (
                <tr key={job.id} className="border-t border-white/10 align-top">
                  <th scope="row" className="p-3 font-medium">
                    {job.type}
                    <span className="mt-0.5 block font-mono text-xs font-normal text-ink-muted">
                      {job.queue} · {job.id.slice(0, 12)}…
                    </span>
                  </th>
                  <td className="p-3 text-ink-muted">{job.workspace?.name ?? "—"}</td>
                  <td className="p-3">
                    <StatusPill value={job.status.replace("_", " ")} tone={statusTone(job.status)} />
                  </td>
                  <td className="p-3 text-ink-muted">
                    {job.attempts}/{job.maxAttempts}
                  </td>
                  <td className="p-3 text-ink-muted">{new Date(job.createdAt).toLocaleString()}</td>
                  <td className="max-w-xs p-3 text-xs text-red-300">{job.error ?? "—"}</td>
                  <td className="p-3">
                    {(job.status === "FAILED" || job.status === "DEAD_LETTER") && (
                      <button
                        type="button"
                        onClick={() => void retry(job)}
                        disabled={busy === job.id}
                        className="rounded-lg border border-white/15 px-3 py-1.5 text-xs font-medium hover:bg-white/10 disabled:opacity-55"
                      >
                        {busy === job.id ? "Retrying…" : "Retry"}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </DataTable>
          )}
        </>
      ) : null}
    </main>
  );
}
