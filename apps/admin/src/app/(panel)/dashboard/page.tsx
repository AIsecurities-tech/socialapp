import { Suspense } from "react";
import { prisma } from "@socialapp/db";

export const dynamic = "force-dynamic";

export default function AdminDashboard() {
  return (
    <div className="mx-auto max-w-6xl p-4 sm:p-6 lg:p-8">
      {/* Header renders instantly */}
      <header>
        <p className="text-sm font-medium text-primary-500">Operations</p>
        <h1 className="mt-1 font-display text-3xl font-semibold">Overview</h1>
        <p className="mt-2 text-sm text-ink-muted">
          Current database totals. Provider records are not considered verified until a live health check succeeds.
        </p>
      </header>

      {/* Main data stream */}
      <Suspense fallback={<AdminDashboardSkeleton />}>
        <AdminDashboardMetrics />
      </Suspense>

      <section className="mt-8 rounded-xl border border-white/10 bg-white/5 p-5">
        <h2 className="font-semibold text-ink">Control-plane status</h2>
        <p className="mt-2 text-sm leading-6 text-ink-muted">
          Use Providers for registered adapter state, API management for configuration and supported live checks, Usage & cost for estimated provider spend, and Users & workspaces for audited support actions.
        </p>
      </section>
    </div>
  );
}

function AdminDashboardSkeleton() {
  return (
    <section aria-label="Platform totals loading" className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {[1, 2, 3, 4, 5, 6].map((key) => (
        <article key={key} className="card-surface p-5 animate-pulse">
          <div className="h-4 w-24 rounded bg-ink/10" />
          <div className="mt-2 h-9 w-16 rounded bg-ink/10" />
        </article>
      ))}
    </section>
  );
}

async function AdminDashboardMetrics() {
  const [userCount, workspaceCount, activeSubCount, postCount, publishedCount, providerCount] = await Promise.all([
    prisma.user.count(),
    prisma.workspace.count(),
    prisma.subscription.count({ where: { status: "ACTIVE" } }),
    prisma.post.count(),
    prisma.post.count({ where: { status: "PUBLISHED" } }),
    prisma.aIProvider.count({ where: { isActive: true } }),
  ]);
  
  const cards = [
    { label: "Users", value: userCount },
    { label: "Workspaces", value: workspaceCount },
    { label: "Active subscriptions", value: activeSubCount },
    { label: "Total posts", value: postCount },
    { label: "Published posts", value: publishedCount },
    { label: "Active provider records", value: providerCount },
  ];

  return (
    <section aria-label="Platform totals" className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {cards.map((card) => (
        <article key={card.label} className="card-surface p-5">
          <p className="text-xs font-medium text-ink-muted">{card.label}</p>
          <p className="mt-2 font-display text-3xl font-semibold text-ink">{card.value.toLocaleString()}</p>
        </article>
      ))}
    </section>
  );
}
