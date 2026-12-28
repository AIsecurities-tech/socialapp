"use client";

import { useCallback, useEffect, useState } from "react";
import { AdminApiError, adminApi } from "@/lib/client-api";
import { Metric, PanelEmpty, PanelError, PanelHeader, PanelLoading, PanelNotice, StatusPill } from "@/components/Panel";

interface Request {
  id: string;
  type: "CONTACT" | "DEMO";
  name: string;
  email: string;
  company: string | null;
  website: string | null;
  message: string | null;
  status: "NEW" | "IN_REVIEW" | "CLOSED";
  createdAt: string;
  updatedAt: string;
}

interface Payload {
  requests: Request[];
  byStatus: Record<string, number>;
  byType: Record<string, number>;
}

const STATUSES: Request["status"][] = ["NEW", "IN_REVIEW", "CLOSED"];

function statusTone(status: Request["status"]) {
  if (status === "NEW") return "warn" as const;
  if (status === "IN_REVIEW") return "ok" as const;
  return "muted" as const;
}

export default function ContactRequestsPage() {
  const [filter, setFilter] = useState("ALL");
  const [data, setData] = useState<Payload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ message: string; tone: "success" | "error" } | null>(null);

  const load = useCallback(async (selected: string) => {
    setLoading(true);
    setError(null);
    try {
      const query = selected === "ALL" ? "" : `?status=${selected}`;
      setData(await adminApi<Payload>(`/api/contact-requests${query}`));
    } catch (caught) {
      setError(caught instanceof AdminApiError ? caught.detail : "Requests could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load(filter);
  }, [load, filter]);

  async function setStatus(request: Request, status: Request["status"]) {
    setBusy(request.id);
    setNotice(null);
    try {
      await adminApi("/api/contact-requests", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: request.id, status }),
      });
      setNotice({ message: `${request.name}'s request is now ${status.replace("_", " ").toLowerCase()}.`, tone: "success" });
      await load(filter);
    } catch (caught) {
      setNotice({ message: caught instanceof AdminApiError ? caught.detail : "The request could not be updated.", tone: "error" });
    } finally {
      setBusy(null);
    }
  }

  return (
    <main className="mx-auto max-w-5xl p-4 sm:p-6 lg:p-8">
      <PanelHeader
        eyebrow="Growth"
        title="Contact and demo requests"
        description="Submissions from the public site. No automated reply is sent — this deployment has no outbound email, so these must be answered directly."
      />
      {notice && <PanelNotice message={notice.message} tone={notice.tone} />}
      {error && <PanelError message={error} onRetry={() => void load(filter)} />}

      {loading && !data ? (
        <PanelLoading label="Loading requests" />
      ) : data ? (
        <>
          <section aria-label="Request summary" className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Metric label="New" value={data.byStatus.NEW ?? 0} highlight={(data.byStatus.NEW ?? 0) > 0} />
            <Metric label="In review" value={data.byStatus.IN_REVIEW ?? 0} />
            <Metric label="Closed" value={data.byStatus.CLOSED ?? 0} />
            <Metric
              label="Demo requests"
              value={data.byType.DEMO ?? 0}
              hint={`${data.byType.CONTACT ?? 0} general enquiries`}
            />
          </section>

          <div className="mt-6 flex flex-wrap gap-2">
            {["ALL", ...STATUSES].map((option) => (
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

          {data.requests.length === 0 ? (
            <PanelEmpty
              title="No requests match this filter"
              description="Submissions from the landing page contact and book-a-demo forms appear here immediately."
            />
          ) : (
            <ul className="mt-6 space-y-4">
              {data.requests.map((request) => (
                <li key={request.id} className="card-surface p-5">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <h2 className="font-display text-lg font-semibold">{request.name}</h2>
                        <StatusPill value={request.type === "DEMO" ? "Demo" : "Contact"} tone={request.type === "DEMO" ? "ok" : "muted"} />
                        <StatusPill value={request.status.replace("_", " ")} tone={statusTone(request.status)} />
                      </div>
                      <p className="mt-1.5 text-sm text-ink-muted">
                        <a href={`mailto:${request.email}`} className="underline underline-offset-2">
                          {request.email}
                        </a>
                        {request.company ? ` · ${request.company}` : ""}
                      </p>
                      {request.website && (
                        <p className="mt-1 text-sm text-ink-muted">
                          <a href={request.website} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
                            {request.website}
                          </a>
                        </p>
                      )}
                      <p className="mt-1 text-xs text-ink-muted">Received {new Date(request.createdAt).toLocaleString()}</p>
                    </div>
                    <div className="flex shrink-0 flex-wrap gap-2">
                      {STATUSES.filter((status) => status !== request.status).map((status) => (
                        <button
                          key={status}
                          type="button"
                          onClick={() => void setStatus(request, status)}
                          disabled={busy === request.id}
                          className="rounded-lg border border-white/15 px-3 py-1.5 text-xs font-medium hover:bg-white/10 disabled:opacity-55"
                        >
                          Mark {status.replace("_", " ").toLowerCase()}
                        </button>
                      ))}
                    </div>
                  </div>
                  {request.message && (
                    <p className="mt-4 whitespace-pre-wrap rounded-lg bg-black/25 p-4 text-sm leading-6 text-ink-muted">
                      {request.message}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </>
      ) : null}
    </main>
  );
}
