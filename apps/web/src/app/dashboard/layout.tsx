import type { Viewport } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { prisma } from "@socialapp/db";
import { getClientSession } from "@/lib/session";
import { dashboardRedirectFor, selectDashboardWorkspace } from "@/lib/dashboard-access";
import { MobileNav, SidebarShell, type Identity } from "@/components/dashboard/SidebarShell";
import { SignOutButton } from "@/components/dashboard/SignOutButton";
import { GlobalUX } from "@/components/dashboard/GlobalUX";
import { SmartAssistantFAB } from "@/components/dashboard/SmartAssistantFAB";

export const dynamic = "force-dynamic";

// viewport-fit=cover makes env(safe-area-inset-*) report the real notch and
// home-indicator insets on iOS; without it they are always 0. The header,
// main area and mobile sheet pad themselves by those insets.
export const viewport: Viewport = { viewportFit: "cover" };

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await getClientSession();
  if (!session) redirect("/login");

  const user = await prisma.user.findUnique({
    where: { id: session.sub },
    select: {
      name: true,
      email: true,
      isDisabled: true,
      memberships: {
        orderBy: { createdAt: "asc" },
        select: {
          workspace: {
            select: {
              id: true,
              name: true,
              isSuspended: true,
              subscription: { select: { status: true, plan: { select: { name: true } } } },
              _count: { select: { brands: true } },
            },
          },
        },
      },
    },
  });
  if (!user || user.isDisabled) redirect("/login");

  // Same workspace choice as requireWorkspaceContext, so the layout and the
  // pages agree on which subscription applies.
  const workspace = selectDashboardWorkspace(
    user.memberships.map(({ workspace: w }) => ({
      ...w,
      brandCount: w._count.brands,
      subscriptionStatus: w.subscription?.status,
    })),
  );
  // A workspace reserved by the team but not yet activated has no dashboard access.
  const destination = dashboardRedirectFor(workspace);
  if (destination) redirect(destination);

  const workspaceName = workspace?.name ?? "Setup required";
  const planName = workspace?.subscription?.plan.name ?? "No plan";
  const identity: Identity = {
    workspaceName,
    planLabel: workspace?.isSuspended ? "Suspended" : planName,
    displayName: user.name ?? user.email,
    email: user.email,
    initial: (workspaceName[0] || user.name?.[0] || user.email[0] || "A").toUpperCase(),
    availableWorkspaces: user.memberships.map((m) => ({
      id: m.workspace.id,
      name: m.workspace.name,
    })),
  };

  return (
    <div className="flex min-h-dvh bg-surface">
      <SidebarShell identity={identity} />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-ink/10 bg-surface-raised">
          <div className="flex h-16 items-center justify-between gap-2 pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] sm:gap-3 sm:pl-[max(1.5rem,env(safe-area-inset-left))] sm:pr-[max(1.5rem,env(safe-area-inset-right))]">
            <div className="flex min-w-0 items-center gap-2 sm:gap-3">
              <Suspense fallback={<span className="h-9 w-9 lg:hidden" />}>
                <MobileNav identity={identity} />
              </Suspense>
              <p className="min-w-0 truncate text-sm font-semibold text-ink">{workspaceName}</p>
              <span className="hidden shrink-0 rounded-full border border-ink/10 bg-ink/5 px-2.5 py-0.5 text-xs font-medium text-ink-muted md:inline">
                {identity.planLabel}
              </span>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <GlobalUX />
              <SmartAssistantFAB />
              <SignOutButton className="hidden rounded-lg border border-ink/15 bg-surface-raised px-3 py-2 text-sm font-medium text-ink hover:bg-ink/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:opacity-55 sm:inline-flex" />
            </div>
          </div>
        </header>
        {/* The assistant lives in the header, so nothing floats over the page;
            the bottom padding only keeps the last content clear of the iOS
            home indicator. */}
        <main className="flex-1 overflow-y-auto p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] sm:p-6 sm:pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:pl-[max(1.5rem,env(safe-area-inset-left))] sm:pr-[max(1.5rem,env(safe-area-inset-right))] lg:p-8 lg:pb-[calc(2rem+env(safe-area-inset-bottom))] lg:pr-[max(2rem,env(safe-area-inset-right))]">
          <div className="mx-auto max-w-6xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
