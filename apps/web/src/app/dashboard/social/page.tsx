"use client";

import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { VerifiedBadge } from "@socialapp/design-system";
import { ErrorBlock, LoadingBlock, PageHeader, Tabs } from "@/components/dashboard/PageShell";

interface PlatformRow {
  platform: string; status: string; requested: boolean;
  generationAvailable: boolean; publishingAvailable: boolean;
}
interface Payload {
  brand: { name: string };
  accounts: { id: string; platform: string; status: string; updatedAt: string }[];
  platforms: PlatformRow[];
  connectedCount: number;
}

const TABS = [
  { id: "connected", label: "Connected Accounts" },
  { id: "platforms", label: "Platforms" },
  { id: "status", label: "Connection Status" },
];

export default function SocialAccountsPage() {
  const tab = useSearchParams().get("tab") ?? "connected";
  const [data, setData] = useState<Payload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true); setError(null);
    try {
      const response = await fetch("/api/social/accounts", { cache: "no-store" });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(typeof payload.error === "string" ? payload.error : "Social accounts could not be loaded.");
      setData(payload);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Social accounts could not be loaded.");
    } finally { setLoading(false); }
  }, []);
  useEffect(() => { void load(); }, [load]);

  return (
    <div>
      <PageHeader
        eyebrow="Social Accounts"
        title="Connections"
        description="Content generation works for every platform. Direct publishing is enabled per platform only after a reviewed OAuth app and a verified sandbox publish."
      />
      <Tabs tabs={TABS} current={tab} basePath="/dashboard/social" />

      {loading ? <LoadingBlock label="Loading accounts" /> : error ? <ErrorBlock message={error} onRetry={() => void load()} /> : data ? (
        <>
          {tab === "connected" && (
            data.connectedCount === 0 ? (
              <div className="rounded-xl border border-dashed border-ink/25 bg-surface-raised p-8">
                <h2 className="font-display text-lg font-semibold text-ink">No accounts connected</h2>
                <p className="mt-2 max-w-2xl text-sm leading-6 text-ink-muted">
                  Connecting an account requires an approved platform app and encrypted token storage, which are not configured in this deployment.
                  Until then you can generate and approve content, and export it manually.
                </p>
                <p className="mt-4 text-xs text-ink-muted">
                  Requested during onboarding: {data.platforms.filter((platform) => platform.requested).map((platform) => platform.platform).join(", ") || "none"}
                </p>
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                {data.accounts.filter((account) => account.status === "CONNECTED").map((account) => (
                  <div key={account.id} className="card-surface flex items-center justify-between p-4">
                    <div>
                      <p className="font-semibold text-ink">{account.platform}</p>
                      <p className="mt-1 text-xs text-ink-muted">Updated {new Date(account.updatedAt).toLocaleDateString()}</p>
                    </div>
                    <VerifiedBadge label="Connected" />
                  </div>
                ))}
              </div>
            )
          )}

          {(tab === "platforms" || tab === "status") && (
            <div className="overflow-x-auto rounded-xl border border-ink/15">
              <table className="min-w-[680px] w-full text-left text-sm">
                <caption className="sr-only">Platform availability and connection status</caption>
                <thead className="border-b border-ink/15 bg-surface text-xs font-semibold text-ink-muted">
                  <tr>
                    <th scope="col" className="px-5 py-3">Platform</th>
                    <th scope="col" className="px-5 py-3">Content generation</th>
                    <th scope="col" className="px-5 py-3">Direct publishing</th>
                    <th scope="col" className="px-5 py-3">Account status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink/10 bg-surface-raised">
                  {data.platforms.map((row) => (
                    <tr key={row.platform} className="hover:bg-primary-50">
                      <th scope="row" className="px-5 py-3 font-medium text-ink">{row.platform.replaceAll("_", " ")}</th>
                      <td className="px-5 py-3">
                        <span className="rounded-full bg-success/10 px-2.5 py-1 text-xs font-semibold text-success">Available</span>
                      </td>
                      <td className="px-5 py-3">
                        <span className="rounded-full bg-ink/5 px-2.5 py-1 text-xs font-semibold text-ink-muted">
                          {row.publishingAvailable ? "Available" : "Not configured"}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-ink-muted">{row.status.replaceAll("_", " ")}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      ) : null}
    </div>
  );
}
