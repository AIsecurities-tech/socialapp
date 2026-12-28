"use client";

import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import * as Dialog from "@radix-ui/react-dialog";
import { Menu, X } from "lucide-react";
import { SidebarNav } from "./Sidebar";
import { SignOutButton } from "./SignOutButton";

export interface Identity {
  workspaceName: string;
  planLabel: string;
  displayName: string;
  /** The signed-in account. Shown in the sidebar footer, because displayName
      holds user.name, which the seed fills with the business name and therefore
      just repeats the workspace title above it. */
  email: string;
  initial: string;
  availableWorkspaces?: { id: string; name: string }[];
}

const STORAGE_KEY = "socialapp.sidebar.collapsed";

/**
 * The desktop sidebar: brand, profile block, navigation, and a collapse toggle.
 *
 * Collapsed state is remembered in localStorage and read after mount, so the
 * server render and first client render agree and React does not report a
 * hydration mismatch.
 */
export function SidebarShell({ identity }: { identity: Identity }) {
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    try {
      setCollapsed(window.localStorage.getItem(STORAGE_KEY) === "true");
    } catch {
      // Storage can be unavailable in private modes; the default stands.
    }
  }, []);

  function toggle() {
    setCollapsed((previous) => {
      const next = !previous;
      try {
        window.localStorage.setItem(STORAGE_KEY, String(next));
      } catch {
        // Losing the preference is acceptable; the toggle still works.
      }
      return next;
    });
  }

  const multiWorkspace = (identity.availableWorkspaces?.length ?? 0) > 1;

  return (
    <aside
      className={`relative hidden shrink-0 flex-col bg-primary-900 text-white transition-[width] duration-300 ease-out lg:flex ${
        collapsed ? "w-[5.25rem]" : "w-[17rem]"
      }`}
    >
      <button
        type="button"
        onClick={toggle}
        aria-expanded={!collapsed}
        aria-label={collapsed ? "Expand navigation" : "Collapse navigation"}
        className="absolute -right-3 top-[3.4rem] z-30 flex h-6 w-6 items-center justify-center rounded-full border border-ink/10 bg-surface-raised text-ink-muted shadow-md transition-colors hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <svg aria-hidden="true" viewBox="0 0 12 12" className={`h-3 w-3 transition-transform duration-300 ${collapsed ? "rotate-180" : ""}`}>
          <path d="M7.5 2.5 L4 6 L7.5 9.5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      <div className={`flex h-16 items-center border-b border-white/10 ${collapsed ? "justify-center px-3" : "px-5"}`}>
        <Link
          href="/dashboard"
          aria-label="SocialApp home"
          className="rounded font-display text-xl font-semibold tracking-tight focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
        >
          {collapsed ? "A" : "SocialApp"}
        </Link>
      </div>

      <div className={`border-b border-white/10 py-4 ${collapsed ? "px-3" : "px-4"}`}>
        <details className="group/workspace relative">
          <summary
            className={`flex list-none items-center gap-3 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-white/80 ${
              multiWorkspace ? "cursor-pointer" : "cursor-default"
            } ${collapsed ? "justify-center" : "justify-between"}`}
          >
            <div className="flex min-w-0 items-center gap-3">
              <span
                aria-hidden="true"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent font-semibold text-white ring-2 ring-white/15"
              >
                {identity.initial}
              </span>
              {!collapsed && (
                <div className="min-w-0">
                  <p className="truncate text-[10.5px] font-semibold uppercase tracking-[0.13em] text-white/60">
                    {identity.planLabel}
                  </p>
                  <p className="truncate text-sm font-medium text-white">{identity.workspaceName}</p>
                </div>
              )}
            </div>
            {!collapsed && multiWorkspace && (
              <svg aria-hidden="true" viewBox="0 0 12 12" className="h-3.5 w-3.5 text-white/60 transition-transform group-open/workspace:-rotate-180">
                <path d="M2.5 4.5 L6 8 L9.5 4.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            )}
          </summary>
          {multiWorkspace && (
            <div className={`absolute left-0 top-14 z-50 w-64 rounded-xl border border-white/10 bg-primary-800 p-2 shadow-2xl ${collapsed ? "left-12" : ""}`}>
              <p className="px-3 pb-2 pt-1 text-[10px] font-semibold uppercase tracking-widest text-white/60">Switch Workspace</p>
              <div className="space-y-1">
                {identity.availableWorkspaces!.map((w) => (
                  <form key={w.id} action="/api/switch-workspace" method="POST">
                    <input type="hidden" name="workspaceId" value={w.id} />
                    <button
                      type="submit"
                      className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 ${
                        w.name === identity.workspaceName ? "bg-white/15 text-white" : "text-white/70 hover:bg-white/10 hover:text-white"
                      }`}
                    >
                      <span className="truncate">{w.name}</span>
                      {w.name === identity.workspaceName && (
                        <svg aria-hidden="true" viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4 text-accent">
                          <path fillRule="evenodd" d="M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.815a.75.75 0 011.05-.145z" clipRule="evenodd" />
                        </svg>
                      )}
                    </button>
                  </form>
                ))}
              </div>
              <div className="mt-2 border-t border-white/10 pt-2">
                <Link href="/dashboard/settings?tab=workspace" className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-white/70 hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80">
                  <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" className="h-4 w-4">
                    <path d="M10 4V16M4 10H16" strokeLinecap="round" />
                  </svg>
                  Create new workspace
                </Link>
              </div>
            </div>
          )}
        </details>
      </div>

      <div className={`flex-1 overflow-y-auto overflow-x-visible py-4 ${collapsed ? "px-[0.9rem]" : "px-3"}`}>
        <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-white/5" />}>
          <SidebarNav collapsed={collapsed} />
        </Suspense>
      </div>

      {!collapsed && (
        <div className="border-t border-white/10 px-4 py-3">
          <p className="truncate text-xs text-white/60" title={identity.email}>{identity.email}</p>
        </div>
      )}
    </aside>
  );
}

/**
 * Mobile navigation (below 1024px): a slide-in sheet. Radix Dialog supplies
 * role="dialog" labelled by the title, the focus trap, Esc and backdrop close,
 * scroll lock, aria-hidden on the rest of the page, aria-expanded/aria-controls
 * on the trigger (aria-controls only while the sheet exists), and returns focus
 * to the trigger on close. aria-modal is set explicitly because Radix relies on
 * aria-hidden alone. Selecting a link closes the sheet via onNavigate, and any
 * route or query change closes it as a fallback.
 */
export function MobileNav({ identity }: { identity: Identity }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const search = useSearchParams().toString();

  useEffect(() => setOpen(false), [pathname, search]);

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>
        <button
          type="button"
          aria-label="Open navigation menu"
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-ink/15 text-ink transition-colors hover:bg-ink/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 lg:hidden"
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-ink/50 lg:hidden" />
        <Dialog.Content
          aria-describedby={undefined}
          aria-modal="true"
          className="fixed inset-y-0 left-0 z-50 flex w-[min(calc(20rem+env(safe-area-inset-left)),calc(100vw-3rem))] flex-col bg-primary-900 pl-[env(safe-area-inset-left)] pt-[env(safe-area-inset-top)] text-white shadow-2xl focus:outline-none lg:hidden"
        >
          <div className="flex h-16 shrink-0 items-center justify-between border-b border-white/10 px-4">
            <Dialog.Title className="font-display text-lg font-semibold">SocialApp</Dialog.Title>
            <Dialog.Close
              aria-label="Close navigation menu"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-white/80 hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </Dialog.Close>
          </div>
          <div className="flex shrink-0 items-center gap-3 border-b border-white/10 px-4 py-3">
            <span aria-hidden="true" className="flex h-9 w-9 items-center justify-center rounded-full bg-accent font-semibold text-white">
              {identity.initial}
            </span>
            <div className="min-w-0">
              <p className="truncate text-[10.5px] font-semibold uppercase tracking-[0.13em] text-white/60">{identity.planLabel}</p>
              <p className="truncate text-sm font-medium text-white">{identity.workspaceName}</p>
            </div>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto px-3 py-4">
            <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-white/5" />}>
              <SidebarNav onNavigate={() => setOpen(false)} />
            </Suspense>
          </div>
          <div className="shrink-0 border-t border-white/10 p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
            <p className="mb-2 truncate px-1 text-xs text-white/60" title={identity.email}>{identity.email}</p>
            <SignOutButton className="w-full rounded-lg border border-white/20 px-4 py-2 text-sm font-medium text-white hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 disabled:opacity-55" />
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
