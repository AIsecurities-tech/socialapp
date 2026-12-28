import { Suspense } from "react";
import { prisma } from "@socialapp/db";
import { requireWorkspaceContext } from "@/lib/api-auth";
import { ErrorBlock, LoadingBlock, PageHeader, StatTile, Tabs, UnavailableState } from "@/components/dashboard/PageShell";

const TABS = [
  { id: "performance", label: "Performance" },
  { id: "audience", label: "Audience" },
  { id: "content", label: "Content Results" },
];

export default async function AnalyticsPage(props: { searchParams: Promise<{ tab?: string }> }) {
  const searchParams = await props.searchParams;
  const tab = searchParams.tab ?? "performance";

  return (
    <div>
      <PageHeader
        eyebrow="Analytics"
        title="Analytics"
        description="Content production data comes from your workspace. Audience and performance figures require a connected platform."
      />
      <Tabs tabs={TABS} current={tab} basePath="/dashboard/analytics" />

      <Suspense fallback={<LoadingBlock label="Loading analytics" />}>
        <AnalyticsMetrics tab={tab} />
      </Suspense>
    </div>
  );
}

async function AnalyticsMetrics({ tab }: { tab: string }) {
  let context;
  try {
    context = await requireWorkspaceContext();
  } catch (error) {
    return <ErrorBlock message="Analytics could not be loaded." onRetry={() => {}} />;
  }

  const brandScope = { brand: { workspaceId: context.workspaceId } };

  const [byStatus, byContentType, connectedAccounts, analyticsRows, totalPosts] = await Promise.all([
    prisma.post.groupBy({ by: ["status"], where: brandScope, _count: { _all: true } }),
    prisma.post.groupBy({ by: ["contentType"], where: brandScope, _count: { _all: true } }),
    prisma.socialAccount.count({ where: { ...brandScope, status: "CONNECTED" } }),
    prisma.analytics.findMany({
      where: { brandId: context.brandId },
      orderBy: { recordedAt: "desc" },
      take: 50,
      select: { id: true, metric: true, value: true, recordedAt: true },
    }),
    prisma.post.count({ where: brandScope }),
  ]);

  const production = {
    totalPosts,
    byStatus: byStatus.map((row) => ({ status: row.status, count: row._count._all })),
    byContentType: byContentType.map((row) => ({ contentType: row.contentType, count: row._count._all })),
  };

  const platformDataAvailable = connectedAccounts > 0 && analyticsRows.length > 0;
  const metrics = analyticsRows;

  const noPlatformData = (
    <UnavailableState
      title="No platform analytics yet"
      reason="Reach, engagement, and audience figures come only from a connected platform's API. No account is connected, so there is nothing real to display — and no estimated or sample numbers are shown in their place."
      unlocks="Connecting a social account once an approved platform app and encrypted token storage are configured."
    />
  );

  if (tab === "performance") {
    return (
      <div className="space-y-6">
        <section aria-label="Content production" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatTile label="Total content" value={production.totalPosts} />
          <StatTile label="Connected accounts" value={connectedAccounts} />
          <StatTile label="Recorded platform metrics" value={metrics.length} />
          <StatTile label="Content types used" value={production.byContentType.length} />
        </section>
        {platformDataAvailable ? (
          <section className="card-surface p-5">
            <h2 className="font-display text-lg font-semibold text-ink">Recorded metrics</h2>
            <ul className="mt-4 divide-y divide-ink/10 text-sm">
              {metrics.map((metric) => (
                <li key={metric.id} className="flex justify-between py-2.5">
                  <span className="text-ink-muted">{metric.metric}</span>
                  <span className="font-semibold text-ink">{metric.value}</span>
                </li>
              ))}
            </ul>
          </section>
        ) : noPlatformData}
      </div>
    );
  }

  if (tab === "audience") {
    return noPlatformData;
  }

  if (tab === "content") {
    return (
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card-surface p-5">
          <h2 className="font-display text-lg font-semibold text-ink">By workflow state</h2>
          <ul className="mt-4 divide-y divide-ink/10 text-sm">
            {production.byStatus.length === 0 && <li className="py-3 text-ink-muted">No content yet.</li>}
            {production.byStatus.map((row) => (
              <li key={row.status} className="flex justify-between py-2.5">
                <span className="text-ink-muted">{row.status.replaceAll("_", " ")}</span>
                <span className="font-semibold text-ink">{row.count}</span>
              </li>
            ))}
          </ul>
        </section>
        <section className="card-surface p-5">
          <h2 className="font-display text-lg font-semibold text-ink">By content type</h2>
          <ul className="mt-4 divide-y divide-ink/10 text-sm">
            {production.byContentType.length === 0 && <li className="py-3 text-ink-muted">No content yet.</li>}
            {production.byContentType.map((row) => (
              <li key={row.contentType} className="flex justify-between py-2.5">
                <span className="capitalize text-ink-muted">{row.contentType.replaceAll("_", " ").toLowerCase()}</span>
                <span className="font-semibold text-ink">{row.count}</span>
              </li>
            ))}
          </ul>
        </section>
        <p className="text-xs leading-5 text-ink-muted lg:col-span-2">
          These are production counts from your own workspace, not platform engagement results.
        </p>
      </div>
    );
  }

  return null;
}
