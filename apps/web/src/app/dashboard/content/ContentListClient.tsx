"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { EmptyState, ErrorBlock, LoadingBlock } from "@/components/dashboard/PageShell";
import { useRouter } from "next/navigation";
import { Image as ImageIcon } from "lucide-react";
import { PlatformChip, StatusPill } from "@socialapp/design-system";
import { RelativeTime } from "@/components/RelativeTime";

interface Variant { id: string; platform: string; caption: string | null; isSelected: boolean }
interface Post {
  id: string;
  contentType: string;
  status: string;
  scheduledAt: string | null;
  createdAt: string;
  variants: Variant[];
  media: { id: string; url: string }[];
}

export function ContentListClient({ 
  posts, 
  status, 
  error 
}: { 
  posts: Post[], 
  status: string,
  error?: string 
}) {
  const router = useRouter();
  const [selected, setSelected] = useState<string[]>([]);
  const [acting, setActing] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [clientError, setClientError] = useState<string | null>(error ?? null);

  const reviewable = useMemo(() => posts.filter((post) => post.status === "REVIEW").map((post) => post.id), [posts]);

  async function runBulk(action: "APPROVE" | "REJECT") {
    if (selected.length === 0) return;
    setActing(true);
    setNotice(null);
    setClientError(null);
    try {
      const response = await fetch("/api/posts/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, postIds: selected }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(typeof data.error === "string" ? data.error : "Bulk action failed.");
      setNotice(`${action === "APPROVE" ? "Approved" : "Rejected"} ${data.updated}. Skipped ${data.skipped}.`);
      setSelected([]);
      router.refresh(); // Refresh the server component
    } catch (caught) {
      setClientError(caught instanceof Error ? caught.message : "Bulk action failed.");
    } finally {
      setActing(false);
    }
  }

  async function runRepurpose() {
    if (selected.length === 0) return;
    setActing(true);
    setNotice(null);
    setClientError(null);
    try {
      const response = await fetch("/api/posts/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "REPURPOSE", postIds: selected }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(typeof data.error === "string" ? data.error : "Repurpose action failed.");
      setNotice(`Repurposed \${data.updated} items into new drafts.`);
      setSelected([]);
      router.refresh();
    } catch (caught) {
      setClientError(caught instanceof Error ? caught.message : "Repurpose action failed.");
    } finally {
      setActing(false);
    }
  }

  return (
    <>
      {notice && <div role="status" className="mb-5 rounded-lg border border-success/25 bg-success/10 p-4 text-sm text-success">{notice}</div>}
      {clientError && <div className="mb-5"><ErrorBlock message={clientError} onRetry={() => router.refresh()} /></div>}

      {reviewable.length > 0 && (
        <div className="mb-5 flex flex-col gap-3 rounded-lg border border-ink/15 bg-surface-raised p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <input
              id="select-all-review"
              type="checkbox"
              checked={selected.length > 0 && selected.length === reviewable.length}
              onChange={(event) => setSelected(event.target.checked ? reviewable : [])}
              className="h-4 w-4"
            />
            <label htmlFor="select-all-review" className="text-sm text-ink">
              Select all in review ({reviewable.length}) · {selected.length} selected
            </label>
          </div>
          <div className="flex gap-2">
            <button type="button" disabled={acting || selected.length === 0} onClick={() => void runBulk("APPROVE")} className="rounded-lg bg-primary-700 px-4 py-2 text-sm font-semibold text-white hover:bg-primary-900 disabled:opacity-40">
              {acting ? "Working…" : "Approve selected"}
            </button>
            <button type="button" disabled={acting || selected.length === 0} onClick={() => void runBulk("REJECT")} className="rounded-lg border border-ink/15 px-4 py-2 text-sm font-medium text-ink hover:bg-ink/5 disabled:opacity-40">
              Reject selected
            </button>
            <button type="button" disabled={acting || selected.length === 0} onClick={() => void runRepurpose()} className="rounded-lg border border-primary-500 bg-primary-50 px-4 py-2 text-sm font-medium text-primary-900 hover:bg-primary-100 disabled:opacity-40">
              Repurpose selected
            </button>
          </div>
        </div>
      )}

      {posts.length === 0 && !clientError ? (
        <EmptyState
          title={status ? `No content in ${status.toLowerCase()}` : "No content yet"}
          description="Generated copy and media appear here with their real workflow state. Failed jobs show as failures, never as sample content."
          action={<Link href="/dashboard/create" className="rounded-lg bg-primary-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-900">Create your first post</Link>}
        />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-ink/15">
          <table className="min-w-[860px] w-full text-left text-sm">
            <caption className="sr-only">Content library</caption>
            <thead className="border-b border-ink/15 bg-surface text-xs font-semibold text-ink-muted">
              <tr>
                <th scope="col" className="px-4 py-3 w-10"><span className="sr-only">Select</span></th>
                <th scope="col" className="px-4 py-3">Status</th>
                <th scope="col" className="px-4 py-3">Type</th>
                <th scope="col" className="px-4 py-3">Content</th>
                <th scope="col" className="px-4 py-3">Platform</th>
                <th scope="col" className="px-4 py-3">Schedule</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink/10 bg-surface-raised">
              {posts.map((post) => {
                const variant = post.variants.find((candidate) => candidate.isSelected) ?? post.variants[0];
                const selectable = post.status === "REVIEW";
                return (
                  <tr key={post.id} className="align-top hover:bg-primary-50">
                    <td className="px-4 py-4">
                      {selectable && (
                        <>
                          <input
                            id={`select-${post.id}`}
                            type="checkbox"
                            className="h-4 w-4"
                            checked={selected.includes(post.id)}
                            onChange={(event) =>
                              setSelected((current) =>
                                event.target.checked ? [...current, post.id] : current.filter((id) => id !== post.id)
                              )
                            }
                          />
                          <label htmlFor={`select-${post.id}`} className="sr-only">Select this item</label>
                        </>
                      )}
                    </td>
                    <td className="px-4 py-4"><StatusPill status={post.status} /></td>
                    <td className="px-4 py-4 capitalize text-ink-muted">{post.contentType.replaceAll("_", " ").toLowerCase()}</td>
                    <td className="max-w-md px-4 py-4">
                      <p className="line-clamp-2 text-ink">{variant?.caption || (post.media.length ? "Generated media" : "No output recorded")}</p>
                      {post.media.length > 0 && (
                        post.media[0].url.startsWith("http") ? (
                          <img src={post.media[0].url} alt="Generated" className="mt-2 h-16 w-16 rounded border border-border object-cover" />
                        ) : (
                          <div className="mt-2 flex h-16 w-16 items-center justify-center rounded border border-border bg-surface-sunken text-ink-subtle" title="Generated image"><ImageIcon className="h-5 w-5" aria-label="Generated image" /></div>
                        )
                      )}
                    </td>
                    <td className="px-4 py-4">{variant?.platform ? <PlatformChip platform={variant.platform} /> : <span className="text-ink-muted">—</span>}</td>
                    <td className="whitespace-nowrap px-4 py-4 text-ink-muted">
                      {post.scheduledAt ? <RelativeTime value={post.scheduledAt} /> : "Not scheduled"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

