"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import SignOutButton from "@/components/SignOutButton";
import { AdminNav } from "@/components/AdminNav";

const STORAGE_KEY = "socialapp.admin.sidebar.collapsed";

/**
 * Admin sidebar: brand, operator identity, navigation, and a collapse toggle.
 *
 * Collapsed state is read from localStorage after mount so the server and first
 * client render match.
 */
export function AdminSidebarShell({
  email,
  role,
  initial,
}: {
  email: string;
  role: "ADMIN" | "SUPER_ADMIN";
  initial: string;
}) {
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    try {
      setCollapsed(window.localStorage.getItem(STORAGE_KEY) === "true");
    } catch {
      // Storage can be unavailable; the expanded default stands.
    }
  }, []);

  function toggle() {
    setCollapsed((previous) => {
      const next = !previous;
      try {
        window.localStorage.setItem(STORAGE_KEY, String(next));
      } catch {
        // Losing the preference is acceptable.
      }
      return next;
    });
  }

  return (
    <aside
      className={`relative hidden shrink-0 flex-col border-r border-white/10 bg-primary-900 transition-[width] duration-300 ease-out lg:flex ${
        collapsed ? "w-[5.25rem]" : "w-[18rem]"
      }`}
    >
      <button
        type="button"
        onClick={toggle}
        aria-expanded={!collapsed}
        aria-label={collapsed ? "Expand navigation" : "Collapse navigation"}
        className="absolute -right-3 top-[3.4rem] z-30 flex h-6 w-6 items-center justify-center rounded-full border border-ink/10 bg-surface-raised text-ink-muted shadow-md transition-colors hover:text-ink"
      >
        <svg aria-hidden="true" viewBox="0 0 12 12" className={`h-3 w-3 transition-transform duration-300 ${collapsed ? "rotate-180" : ""}`}>
          <path d="M7.5 2.5 L4 6 L7.5 9.5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      <div className={`flex h-16 items-center border-b border-white/10 ${collapsed ? "justify-center px-3" : "px-5"}`}>
        <Link href="/dashboard" className="font-display text-lg font-semibold text-white">
          {collapsed ? <span className="text-amber-400">A</span> : <>SocialApp <span className="text-amber-400">Admin</span></>}
        </Link>
      </div>

      <div className={`border-b border-white/10 py-4 ${collapsed ? "px-3" : "px-4"}`}>
        <div className={`flex items-center gap-3 ${collapsed ? "justify-center" : ""}`}>
          <span
            aria-hidden="true"
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full font-semibold text-primary-900 ring-2 ring-white/15 ${
              role === "SUPER_ADMIN" ? "bg-amber-400" : "bg-white/70"
            }`}
          >
            {initial}
          </span>
          {!collapsed && (
            <div className="min-w-0">
              <p className="truncate text-[10.5px] font-semibold uppercase tracking-[0.13em] text-white/40">
                {role.replace("_", " ")}
              </p>
              <p className="truncate text-sm font-medium text-white">{email}</p>
            </div>
          )}
        </div>
      </div>

      <div className={`flex-1 overflow-y-auto overflow-x-visible py-4 ${collapsed ? "px-[0.9rem]" : "px-3"}`}>
        <AdminNav role={role} collapsed={collapsed} />
      </div>

      {!collapsed && (
        <div className="border-t border-white/10 p-4">
          <SignOutButton />
        </div>
      )}
    </aside>
  );
}
