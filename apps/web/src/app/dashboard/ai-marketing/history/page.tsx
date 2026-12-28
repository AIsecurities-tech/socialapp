"use client";

import { useEffect, useState } from "react";
import { PageHeader, LoadingBlock, ErrorBlock } from "@/components/dashboard/PageShell";
import Link from "next/link";

interface AIHistoryRecord {
  id: string;
  featureKey: string;
  status: string;
  creditsConsumed: number;
  createdAt: string;
  outputReferences: any;
}

export default function AIHistoryPage() {
  const [history, setHistory] = useState<AIHistoryRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(0);
  const TAKE = 20;

  useEffect(() => {
    fetchHistory();
  }, [page]);

  const fetchHistory = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/ai-history?take=${TAKE}&skip=${page * TAKE}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to fetch AI history");
      setHistory(data.history);
      setTotal(data.total);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl p-6">
      <PageHeader 
        eyebrow="AI Marketing"
        title="AI History & Usage" 
        description="A complete log of all AI generations performed in your workspace."
      />

      {loading && history.length === 0 ? (
        <LoadingBlock label="Loading History" />
      ) : error && history.length === 0 ? (
        <ErrorBlock message={error} onRetry={fetchHistory} />
      ) : (
        <div className="mt-6 card-surface overflow-hidden">
          <table className="w-full text-left text-sm">
            <thead className="bg-ink/5 text-ink-muted">
              <tr>
                <th className="p-4 font-semibold">Date & Time</th>
                <th className="p-4 font-semibold">Feature / Module</th>
                <th className="p-4 font-semibold">Status</th>
                <th className="p-4 font-semibold text-right">Credits Used</th>
                <th className="p-4 font-semibold">Result</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink/10">
              {history.map((record) => (
                <tr key={record.id} className="hover:bg-ink/[0.02] transition-colors">
                  <td className="p-4 text-ink">{new Date(record.createdAt).toLocaleString()}</td>
                  <td className="p-4 text-ink font-medium">{record.featureKey}</td>
                  <td className="p-4">
                    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold ${
                      record.status === "SUCCESS" ? "bg-success/10 text-success" :
                      record.status === "FAILED" ? "bg-error/10 text-error" : "bg-warning/10 text-warning"
                    }`}>
                      {record.status}
                    </span>
                  </td>
                  <td className="p-4 text-right font-medium text-ink">{record.creditsConsumed}</td>
                  <td className="p-4 text-ink-muted">
                    {record.outputReferences && record.outputReferences.campaignId ? (
                      <Link href={`/dashboard/ai-marketing/campaigns/${record.outputReferences.campaignId}`} className="text-primary-700 hover:underline">
                        View Campaign
                      </Link>
                    ) : record.outputReferences && record.outputReferences.contentItemId ? (
                      <Link href={`/dashboard/content`} className="text-primary-700 hover:underline">
                        View Content
                      </Link>
                    ) : (
                      <span className="text-xs">N/A</span>
                    )}
                  </td>
                </tr>
              ))}
              {history.length === 0 && (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-ink-muted">
                    No AI generations have been performed yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
          
          {total > TAKE && (
            <div className="flex items-center justify-between border-t border-ink/10 p-4">
              <span className="text-sm text-ink-muted">
                Showing {page * TAKE + 1} to {Math.min((page + 1) * TAKE, total)} of {total}
              </span>
              <div className="flex gap-2">
                <button 
                  onClick={() => setPage(p => Math.max(0, p - 1))}
                  disabled={page === 0}
                  className="rounded px-3 py-1 text-sm border border-ink/20 disabled:opacity-50 hover:bg-ink/5"
                >
                  Previous
                </button>
                <button 
                  onClick={() => setPage(p => p + 1)}
                  disabled={(page + 1) * TAKE >= total}
                  className="rounded px-3 py-1 text-sm border border-ink/20 disabled:opacity-50 hover:bg-ink/5"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
