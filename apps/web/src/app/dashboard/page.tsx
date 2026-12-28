import { Suspense } from "react";
import Link from "next/link";
import { prisma } from "@socialapp/db";
import { getCreditBalance } from "@socialapp/core";
import { ApiAccessError, requireWorkspaceContext } from "@/lib/api-auth";
import { AuditLogRow, PlatformChip, StatusPill } from "@socialapp/design-system";
import { TimeAgo } from "@/components/dashboard/overview/TimeAgo";
import { Greeting } from "@/components/dashboard/overview/Greeting";

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

export default function DashboardOverviewPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardOverview />
    </Suspense>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6" aria-label="Loading your overview">
      <div className="h-14 w-72 max-w-full animate-pulse rounded-lg bg-ink/10" />
      <div className="h-36 animate-pulse rounded-xl bg-ink/10" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((key) => <div key={key} className="h-28 animate-pulse rounded-xl bg-ink/10" />)}
      </div>
    </div>
  );
}

type Problem = { title: string; body: string; href?: string; cta?: string };

function problemFor(error: unknown): Problem {
  const code = error instanceof ApiAccessError ? error.code : "";
  switch (code) {
    case "ONBOARDING_REQUIRED":
    case "BRAND_REQUIRED":
      return { title: "Finish setting up your workspace", body: "Add your business details so we can start writing for you.", href: "/onboarding", cta: "Continue setup" };
    case "SUBSCRIPTION_REQUIRED":
    case "SUBSCRIPTION_INACTIVE":
      return { title: "Your plan isn't active", body: "Choose or reactivate a plan to keep creating content.", href: "/dashboard/billing", cta: "Open billing" };
    case "SUBSCRIPTION_PENDING":
      return { title: "Your workspace is reserved", body: "We're getting it ready. You'll be able to start once it's activated.", href: "/activation-pending", cta: "See status" };
    case "WORKSPACE_SUSPENDED":
      return { title: "This workspace is paused", body: "Please contact support and we'll help you get back in." };
    default:
      return { title: "We couldn't load your overview", body: "Refresh to try again." };
  }
}

function ProblemCard({ problem }: { problem: Problem }) {
  return (
    <div role="alert" className="mx-auto max-w-xl rounded-xl border border-border bg-surface-raised p-6 text-center shadow-xs sm:p-8">
      <h1 className="font-display text-xl font-semibold text-ink">{problem.title}</h1>
      <p className="mt-2 text-sm text-ink-muted">{problem.body}</p>
      {problem.href && (
        <Link href={problem.href} className="mt-5 inline-flex rounded-lg bg-primary-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-900">
          {problem.cta}
        </Link>
      )}
    </div>
  );
}

const ACTION_LABELS: Record<string, string> = {
  POST_APPROVED: "Post approved",
  POST_REJECTED: "Post rejected",
  POST_SCHEDULED: "Post scheduled",
  POST_PUBLISH_QUEUED: "Post queued to publish",
  BRAND_BRAIN_UPDATED: "Brand details updated",
  "automation.created": "Automation created",
  "automation.deleted": "Automation deleted",
  "settings.updated": "Settings updated",
  "account.password_changed": "Password changed",
  "auth.oauth_unlinked": "Sign-in method unlinked",
  REPURPOSE: "Content repurposed",
};

function actionLabel(action: string): string {
  if (ACTION_LABELS[action]) return ACTION_LABELS[action];
  const words = action.replace(/[._]+/g, " ").trim().toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

function excerpt(text: string | null | undefined, max = 110): string | null {
  const clean = text?.replace(/\s+/g, " ").trim();
  if (!clean) return null;
  return clean.length > max ? `${clean.slice(0, max - 1).trimEnd()}…` : clean;
}

const plural = (n: number, one: string, many: string) => `${n.toLocaleString()} ${n === 1 ? one : many}`;

async function DashboardOverview() {
  let context;
  try {
    context = await requireWorkspaceContext();
  } catch (error) {
    return <ProblemCard problem={problemFor(error)} />;
  }

  try {
    return await renderOverview(context);
  } catch {
    return <ProblemCard problem={problemFor(null)} />;
  }
}

async function renderOverview(context: Awaited<ReturnType<typeof requireWorkspaceContext>>) {
  const brandScope = { brand: { workspaceId: context.workspaceId } };
  const now = new Date();
  const weekEnd = new Date(now.getTime() + WEEK_MS);

  const [creditBalance, statusGroups, scheduledThisWeek, connectedAccounts, plan, recentPosts, rawAudit, user] = await Promise.all([
    getCreditBalance(context.workspaceId),
    prisma.post.groupBy({ by: ["status"], where: brandScope, _count: { _all: true } }),
    prisma.post.count({ where: { ...brandScope, status: "SCHEDULED", scheduledAt: { gte: now, lte: weekEnd } } }),
    prisma.socialAccount.count({ where: { ...brandScope, status: "CONNECTED" } }),
    prisma.subscription.findUnique({
      where: { workspaceId: context.workspaceId },
      select: { plan: { select: { name: true, credits: true } } },
    }),
    prisma.post.findMany({
      where: brandScope,
      orderBy: { createdAt: "desc" },
      take: 6,
      select: {
        id: true,
        status: true,
        createdAt: true,
        _count: { select: { media: true } },
        variants: {
          orderBy: [{ isSelected: "desc" }, { createdAt: "asc" }],
          take: 1,
          select: { platform: true, caption: true },
        },
      },
    }),
    prisma.auditLog.findMany({
      where: { workspaceId: context.workspaceId },
      orderBy: { createdAt: "desc" },
      take: 6,
      select: { id: true, action: true, createdAt: true, user: { select: { email: true, name: true } } },
    }),
    prisma.user.findUnique({ where: { id: context.userId }, select: { name: true } }),
  ]);

  const counts: Record<string, number> = {};
  let totalPosts = 0;
  for (const g of statusGroups) {
    counts[g.status] = g._count._all;
    totalPosts += g._count._all;
  }
  const review = counts.REVIEW ?? 0;
  const approved = counts.APPROVED ?? 0;
  const failed = counts.FAILED ?? 0;

  const firstName = user?.name?.trim().split(/\s+/)[0] || context.workspaceName;

  const focus =
    review > 0
      ? { title: `Review ${plural(review, "post", "posts")}`, body: "Approve or edit what we wrote before it goes anywhere.", href: "/dashboard/content?status=REVIEW", cta: `Review ${review === 1 ? "post" : "posts"}` }
      : approved > 0
        ? { title: `Schedule ${plural(approved, "approved post", "approved posts")}`, body: "These are ready. Pick the days and times they go out.", href: "/dashboard/calendar", cta: "Open calendar" }
        : totalPosts === 0
          ? { title: "Write your first caption", body: "Tell us what you want to say and we'll draft it in your voice.", href: "/dashboard/content/create", cta: "Start writing" }
          : { title: "Plan this week", body: "Map out the next few days of content in one go.", href: "/dashboard/create", cta: "Plan the week" };

  const credits = plan?.plan?.credits;
  const creditPct = credits && credits > 0 ? Math.max(0, Math.min(100, Math.round((creditBalance / credits) * 100))) : null;
  const creditsLow = creditPct !== null && creditPct < 20;

  const tiles = [
    { label: "Credits", value: creditBalance, sub: credits ? `of ${credits.toLocaleString()} this period` : "available", href: "/dashboard/billing", bar: creditPct },
    { label: "Awaiting review", value: review, sub: review === 1 ? "post to look at" : "posts to look at", href: "/dashboard/content?status=REVIEW" },
    { label: "Scheduled this week", value: scheduledThisWeek, sub: "next 7 days", href: "/dashboard/calendar" },
    { label: "Connected accounts", value: connectedAccounts, sub: connectedAccounts === 0 ? "connect one to publish" : "ready to publish", href: "/dashboard/social" },
  ];

  const secondary = [
    ...(connectedAccounts === 0 ? [{ label: "Connect an account", href: "/dashboard/social" }] : []),
    { label: "Create content", href: "/dashboard/content/create" },
    { label: "Open calendar", href: "/dashboard/calendar" },
  ];

  return (
    <div className="space-y-6 sm:space-y-8">
      <header>
        <Greeting name={firstName} />
      </header>

      <section aria-labelledby="focus-title" className="rounded-xl border border-border bg-surface-raised p-5 shadow-xs sm:p-6">
        <p className="text-xs font-semibold uppercase tracking-wide text-primary-700">Focus for today</p>
        <div className="mt-2 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <h2 id="focus-title" className="font-display text-xl font-semibold text-ink sm:text-2xl">{focus.title}</h2>
            <p className="mt-1 text-sm text-ink-muted">{focus.body}</p>
          </div>
          <Link href={focus.href} className="shrink-0 rounded-lg bg-primary-700 px-5 py-2.5 text-center text-sm font-semibold text-white hover:bg-primary-900">
            {focus.cta}
          </Link>
        </div>
        <nav aria-label="Other shortcuts" className="mt-4 flex flex-wrap gap-x-5 gap-y-2 border-t border-border pt-4 text-sm">
          {secondary.map((s) => (
            <Link key={s.href + s.label} href={s.href} className="font-medium text-primary-700 hover:text-primary-900 hover:underline">{s.label}</Link>
          ))}
        </nav>
        {failed > 0 && (
          <p className="mt-3 text-sm text-ink-muted">
            <Link href="/dashboard/content?status=FAILED" className="font-medium text-warning-800 hover:underline">
              {plural(failed, "draft", "drafts")} failed to generate
            </Link>
            . Open {failed === 1 ? "it" : "them"} to try again.
          </p>
        )}
      </section>

      <section aria-label="Workspace statistics" className="grid gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-4">
        {tiles.map((tile) => (
          <Link key={tile.label} href={tile.href} className="min-w-0 rounded-xl border border-border bg-surface-raised p-4 shadow-xs transition-colors hover:border-primary-700">
            <p className="text-sm font-medium text-ink-muted">{tile.label}</p>
            <p className="mt-1.5 font-display text-3xl font-semibold text-ink">{tile.value.toLocaleString()}</p>
            {typeof tile.bar === "number" && (
              <div
                role="progressbar"
                aria-label="Credits remaining"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={tile.bar}
                className="mt-2 h-1.5 overflow-hidden rounded-full bg-ink/10"
              >
                <div className={`h-full rounded-full ${creditsLow ? "bg-warning-500" : "bg-primary-700"}`} style={{ width: `${tile.bar}%` }} />
              </div>
            )}
            <p className={`mt-1.5 text-xs ${tile.label === "Credits" && creditsLow ? "font-medium text-warning-800" : "text-ink-muted"}`}>
              {tile.label === "Credits" && creditsLow ? "Running low. " : ""}{tile.sub}
            </p>
          </Link>
        ))}
      </section>

      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <section aria-labelledby="recent-title" className="min-w-0 rounded-xl border border-border bg-surface-raised p-5 shadow-xs">
          <div className="flex items-baseline justify-between gap-3">
            <h2 id="recent-title" className="font-display text-lg font-semibold text-ink">Recent posts</h2>
            {recentPosts.length > 0 && <Link href="/dashboard/content" className="text-sm font-medium text-primary-700 hover:text-primary-900">View all</Link>}
          </div>
          {recentPosts.length === 0 ? (
            <div className="mt-4 rounded-lg border border-dashed border-border p-6 text-center">
              <p className="text-sm text-ink-muted">No posts yet. Your drafts will show up here.</p>
              <Link href="/dashboard/content/create" className="mt-3 inline-flex rounded-lg bg-primary-700 px-4 py-2 text-sm font-semibold text-white hover:bg-primary-900">
                Write your first caption
              </Link>
            </div>
          ) : (
            <ul className="mt-4 grid gap-3 sm:grid-cols-2">
              {recentPosts.map((post) => {
                const variant = post.variants[0];
                const text = excerpt(variant?.caption) ?? (post._count.media > 0 ? "Generated image" : "No caption yet");
                return (
                  <li key={post.id} className="min-w-0">
                    <Link href={`/dashboard/content?status=${post.status}`} className="flex h-full flex-col gap-2 rounded-lg border border-border p-3 transition-colors hover:border-primary-700">
                      <div className="flex flex-wrap items-center gap-2">
                        {variant && <PlatformChip platform={variant.platform} size="sm" />}
                        <StatusPill status={post.status} />
                      </div>
                      <p className="line-clamp-3 break-words text-sm text-ink">{text}</p>
                      <TimeAgo value={post.createdAt} className="mt-auto text-xs text-ink-muted" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section aria-labelledby="activity-title" className="min-w-0 rounded-xl border border-border bg-surface-raised p-5 shadow-xs">
          <h2 id="activity-title" className="font-display text-lg font-semibold text-ink">Recent activity</h2>
          <div className="mt-3">
            {rawAudit.length === 0 ? (
              <p className="py-6 text-sm text-ink-muted">Nothing yet. Approvals and schedule changes will appear here.</p>
            ) : (
              rawAudit.map((entry) => (
                <AuditLogRow
                  key={entry.id}
                  action={actionLabel(entry.action)}
                  actor={entry.user?.name ?? entry.user?.email ?? "System"}
                  timestamp={<TimeAgo value={entry.createdAt} />}
                  dateTime={entry.createdAt.toISOString()}
                />
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
