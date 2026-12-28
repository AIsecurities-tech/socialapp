"use client";

import { useCallback, useEffect, useState } from "react";
import { AdminApiError, adminApi } from "@/lib/client-api";
import { DataTable, Metric, PanelEmpty, PanelError, PanelHeader, PanelLoading, StatusPill } from "@/components/Panel";

interface Post {
  id: string;
  contentType: string;
  status: string;
  scheduledAt: string | null;
  createdAt: string;
  brandName: string;
  workspaceId: string;
  workspaceName: string;
  platform: string | null;
  excerpt: string | null;
  variantCount: number;
}

interface ContentResponse {
  posts: Post[];
  byStatus: Record<string, number>;
  total: number;
  needsAttention: number;
  statuses: string[];
}

function statusTone(status: string) {
  if (status === "PUBLISHED" || status === "APPROVED") return "ok" as const;
  if (status === "FAILED" || status === "REJECTED") return "bad" as const;
  if (status === "REVIEW" || status === "SCHEDULED" || status === "PUBLISHING" || status === "GENERATING") return "warn" as const;
  return "muted" as const;
}

export default function AdminContentPage() {
  const [status, setStatus] = useState("ALL");
  const [data, setData] = useState<ContentResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (selected: string) => {
    setLoading(true);
    setError(null);
    try {
      const query = selected === "ALL" ? "" : `?status=${selected}`;
      setData(await adminApi<ContentResponse>(`/api/content${query}`));
    } catch (caught) {
      setError(caught instanceof AdminApiError ? caught.detail : "Content could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load(status);
  }, [load, status]);

  return (
    <main className="mx-auto max-w-6xl p-4 sm:p-6 lg:p-8">
      <PanelHeader
        eyebrow="Operations"
        title="Content oversight"
        description="Read-only view of content across every workspace, for support and diagnosis. Editing a client's content stays with the client."
      />
      {error && <PanelError message={error} onRetry={() => void load(status)} />}

      {loading && !data ? (
        <PanelLoading label="Loading content" />
      ) : data ? (
        <>
          <section aria-label="Content summary" className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Metric label="Total content records" value={data.total} />
            <Metric label="Awaiting review" value={data.byStatus.REVIEW ?? 0} />
            <Metric label="Scheduled" value={data.byStatus.SCHEDULED ?? 0} />
            <Metric
              label="Failed or rejected"
              value={data.needsAttention}
              highlight={data.needsAttention > 0}
              hint={data.needsAttention > 0 ? "Worth a look" : undefined}
            />
          </section>

          <div className="mt-6 flex flex-wrap gap-2">
            {["ALL", ...data.statuses].map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setStatus(option)}
                aria-pressed={status === option}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold ${
                  status === option ? "bg-accent text-white" : "bg-white/10 text-ink-muted hover:bg-white/15"
                }`}
              >
                {option.replace("_", " ")}
                {option !== "ALL" && data.byStatus[option] ? ` (${data.byStatus[option]})` : ""}
              </button>
            ))}
          </div>

          {data.posts.length === 0 ? (
            <PanelEmpty
              title="No content matches this filter"
              description="Content appears here as soon as a client generates a draft in any workspace."
            />
          ) : (
            <DataTable
              columns={["Workspace / brand", "Type", "Status", "Platform", "Created", "Preview"]}
              caption="Content across all workspaces"
              minWidth={980}
            >
              {data.posts.map((post) => (
                <tr key={post.id} className="border-t border-white/10 align-top">
                  <th scope="row" className="p-3 font-medium">
                    {post.workspaceName}
                    <span className="mt-0.5 block text-xs font-normal text-ink-muted">{post.brandName}</span>
                  </th>
                  <td className="p-3 text-ink-muted">{post.contentType.replace("_", " ")}</td>
                  <td className="p-3">
                    <StatusPill value={post.status.replace("_", " ")} tone={statusTone(post.status)} />
                  </td>
                  <td className="p-3 text-ink-muted">{post.platform?.replaceAll("_", " ") ?? "—"}</td>
                  <td className="p-3 text-ink-muted">{new Date(post.createdAt).toLocaleDateString()}</td>
                  <td className="max-w-sm p-3 text-xs text-ink-muted">
                    {post.excerpt ? `${post.excerpt}${post.excerpt.length >= 160 ? "…" : ""}` : `${post.variantCount} variant(s), none selected`}
                  </td>
                </tr>
              ))}
            </DataTable>
          )}

          <p className="mt-4 text-xs text-ink-muted">
            The 100 most recent matching records are listed. Previews are truncated to 160 characters.
          </p>
        </>
      ) : null}
    </main>
  );
}
