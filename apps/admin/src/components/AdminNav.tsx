"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, useRef } from "react";
import { ADMIN_NAV_GROUPS, findAdminActiveGroupId, type AdminNavGroup, type AdminNavItem } from "@/lib/navigation";

export function AdminNav({
  role,
  onNavigate,
  collapsed = false,
}: {
  role: "ADMIN" | "SUPER_ADMIN";
  onNavigate?: () => void;
  collapsed?: boolean;
}) {
  const pathname = usePathname();
  const activeGroupId = findAdminActiveGroupId(pathname);
  
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [flyoutId, setFlyoutId] = useState<string | null>(null);

  const navRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (activeGroupId) {
      setExpandedId(activeGroupId);
    }
  }, [activeGroupId]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (navRef.current && !navRef.current.contains(event.target as Node)) {
        setExpandedId(null);
        setFlyoutId(null);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  function toggle(groupId: string) {
    setExpandedId((prev) => (prev === groupId ? null : groupId));
  }

  function toggleFlyout(groupId: string) {
    setFlyoutId((prev) => (prev === groupId ? null : groupId));
  }

  function handleNonExpandableClick() {
    setExpandedId(null);
    setFlyoutId(null);
    onNavigate?.();
  }

  return (
    <nav ref={navRef} aria-label="Admin navigation" className={collapsed ? "space-y-1.5" : "space-y-1"}>
      {!collapsed && (
        <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-[0.13em] text-white/35">Control</p>
      )}

      {ADMIN_NAV_GROUPS.map((group) => {
        const groupHoldsCurrent = group.id === activeGroupId;
        const isOpen = !collapsed && expandedId === group.id;
        const isFlyoutOpen = collapsed && flyoutId === group.id;
        const panelId = `admin-nav-${group.id}`;
        const hasChildren = group.items && group.items.length > 0;

        if (collapsed) {
          return (
            <CollapsedGroup
              key={group.id}
              group={group}
              groupHoldsCurrent={groupHoldsCurrent}
              pathname={pathname}
              role={role}
              isOpen={isFlyoutOpen}
              onToggle={() => toggleFlyout(group.id)}
              onNavigate={handleNonExpandableClick}
            />
          );
        }

        return (
          <div key={group.id}>
            {hasChildren ? (
              <button
                type="button"
                onClick={() => toggle(group.id)}
                aria-expanded={isOpen}
                aria-controls={panelId}
                className={`group/row flex w-full items-center justify-between rounded-xl border py-2 pl-2 pr-3 text-left transition-colors duration-200 ${
                  groupHoldsCurrent || isOpen
                    ? "border-white/15 bg-white/[0.13]"
                    : "border-transparent hover:bg-white/[0.07]"
                }`}
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <span
                    aria-hidden="true"
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[15px] transition-colors ${
                      groupHoldsCurrent || isOpen
                        ? "bg-white/15 text-white"
                        : "bg-white/[0.06] text-white/55 group-hover/row:text-white/80"
                    }`}
                  >
                    {group.icon}
                  </span>
                  <span
                    className={`truncate text-sm font-medium ${
                      groupHoldsCurrent || isOpen ? "text-white" : "text-white/70"
                    }`}
                  >
                    {group.label}
                  </span>
                </div>
                <Chevron open={isOpen} />
              </button>
            ) : (
              <Link
                href={(group as any).href || "/"}
                onClick={handleNonExpandableClick}
                aria-current={groupHoldsCurrent ? "page" : undefined}
                className={`group/row flex w-full items-center gap-3 rounded-xl border py-2 pl-2 pr-3 text-left transition-colors duration-200 ${
                  groupHoldsCurrent
                    ? "border-white/15 bg-white/[0.13]"
                    : "border-transparent hover:bg-white/[0.07]"
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[15px] transition-colors ${
                    groupHoldsCurrent
                      ? "bg-white/15 text-white"
                      : "bg-white/[0.06] text-white/55 group-hover/row:text-white/80"
                  }`}
                >
                  {group.icon}
                </span>
                <span className={`truncate text-sm font-medium ${groupHoldsCurrent ? "text-white" : "text-white/70"}`}>
                  {group.label}
                </span>
              </Link>
            )}

            <div
              id={panelId}
              className={`grid transition-all duration-300 ease-in-out ${
                isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
              }`}
            >
              <div className="overflow-hidden">
                <div className="relative ml-[1.45rem] mb-1.5 mt-0.5 pl-4">
                  <span
                    aria-hidden="true"
                    className="absolute left-0 top-0 w-px bg-white/15"
                    style={{ height: "calc(100% - 1.1rem)" }}
                  />
                  <ul>
                    {group.items.map((item) => (
                      <RecursiveAdminItem
                        key={item.href}
                        item={item}
                        pathname={pathname}
                        role={role}
                        onNavigate={onNavigate}
                      />
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </nav>
  );
}

function RecursiveAdminItem({ item, pathname, role, onNavigate }: { item: AdminNavItem; pathname: string; role: "ADMIN" | "SUPER_ADMIN"; onNavigate?: () => void }) {
  const [isOpen, setIsOpen] = useState(false);
  // @ts-ignore - nested items support
  const hasChildren = item.items && item.items.length > 0;
  const isSelfActive = pathname === item.href;
  // @ts-ignore
  const isChildActive = hasChildren && item.items!.some((child) => pathname === child.href || pathname.startsWith(`${child.href}/`));
  const active = isSelfActive || isChildActive || pathname.startsWith(`${item.href}/`);
  const readOnlyForThisRole = item.superAdminOnly && role !== "SUPER_ADMIN";
  
  useEffect(() => {
    if (isChildActive) setIsOpen(true);
  }, [isChildActive]);

  if (!hasChildren) {
    return (
      <li className="relative">
        <span aria-hidden="true" className="absolute left-0 top-[1.1rem] h-px w-2.5 bg-white/15" />
        <Link
          href={item.href}
          onClick={onNavigate}
          title={readOnlyForThisRole ? `${item.hint} — read-only for your role` : item.hint}
          aria-current={active ? "page" : undefined}
          className={`flex items-center justify-between gap-2 rounded-lg px-3 py-[0.45rem] text-[13px] transition-colors ${
            active
              ? "bg-white/[0.14] font-semibold text-white"
              : "text-white/55 hover:bg-white/[0.06] hover:text-white"
          }`}
        >
          <span className="truncate">{item.label}</span>
          {readOnlyForThisRole && (
            <span className="shrink-0 rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-medium text-white/45">
              Read
            </span>
          )}
        </Link>
      </li>
    );
  }

  const panelId = `subnav-${item.label.replace(/\s+/g, '-')}`;

  return (
    <li className="relative">
      <span aria-hidden="true" className="absolute left-0 top-[1.1rem] h-px w-2.5 bg-white/15" />
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        aria-expanded={isOpen}
        aria-controls={panelId}
        className={`flex w-full items-center justify-between rounded-lg px-3 py-[0.45rem] text-[13px] transition-colors ${
          active || isOpen
            ? "bg-white/[0.14] font-semibold text-white"
            : "text-white/55 hover:bg-white/[0.06] hover:text-white"
        }`}
      >
        <span className="truncate">{item.label}</span>
        <Chevron open={isOpen} />
      </button>
      
      <div
        id={panelId}
        className={`grid transition-all duration-300 ease-in-out ${
          isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
        }`}
      >
        <div className="overflow-hidden">
          <div className="relative ml-2 mt-0.5 mb-1.5 pl-3">
            <span
              aria-hidden="true"
              className="absolute left-0 top-0 w-px bg-white/15"
              style={{ height: `calc(100% - 1.1rem)` }}
            />
            <ul>
              {/* @ts-ignore */}
              {item.items!.map((child) => (
                <RecursiveAdminItem
                  key={child.href}
                  item={child}
                  pathname={pathname}
                  role={role}
                  onNavigate={onNavigate}
                />
              ))}
            </ul>
          </div>
        </div>
      </div>
    </li>
  );
}

function CollapsedGroup({
  group,
  groupHoldsCurrent,
  pathname,
  role,
  isOpen,
  onToggle,
  onNavigate,
}: {
  group: AdminNavGroup;
  groupHoldsCurrent: boolean;
  pathname: string;
  role: "ADMIN" | "SUPER_ADMIN";
  isOpen: boolean;
  onToggle: () => void;
  onNavigate: () => void;
}) {
  const hasChildren = group.items && group.items.length > 0;

  return (
    <div className="relative">
      {hasChildren ? (
        <button
          type="button"
          onClick={onToggle}
          title={group.label}
          aria-expanded={isOpen}
          className={`flex h-11 w-11 items-center justify-center rounded-xl text-[15px] transition-colors ${
            groupHoldsCurrent || isOpen
              ? "bg-white/[0.15] text-white"
              : "bg-white/[0.05] text-white/55 hover:bg-white/10 hover:text-white"
          }`}
        >
          <span aria-hidden="true">{group.icon}</span>
          <span className="sr-only">{group.label}</span>
        </button>
      ) : (
        <Link
          href={(group as any).href || "/"}
          onClick={onNavigate}
          title={group.label}
          aria-current={groupHoldsCurrent ? "page" : undefined}
          className={`flex h-11 w-11 items-center justify-center rounded-xl text-[15px] transition-colors ${
            groupHoldsCurrent
              ? "bg-white/[0.15] text-white"
              : "bg-white/[0.05] text-white/55 hover:bg-white/10 hover:text-white"
          }`}
        >
          <span aria-hidden="true">{group.icon}</span>
          <span className="sr-only">{group.label}</span>
        </Link>
      )}

      <div
        className={`absolute left-full top-0 z-50 pl-3 transition-[opacity,visibility] duration-200 ${
          isOpen ? "visible opacity-100" : "invisible opacity-0"
        }`}
      >
        <div className="w-60 rounded-xl border border-white/10 bg-primary-900/95 p-2 shadow-2xl backdrop-blur">
          <p className="px-2.5 pb-1.5 pt-1 text-[11px] font-semibold uppercase tracking-wide text-white/40">
            {group.label}
          </p>
          <ul>
            {group.items.map((item) => (
              <RecursiveAdminFlyoutItem
                key={item.href}
                item={item}
                pathname={pathname}
                role={role}
                onNavigate={onNavigate}
              />
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

function RecursiveAdminFlyoutItem({
  item,
  pathname,
  role,
  onNavigate,
}: {
  item: AdminNavItem;
  pathname: string;
  role: "ADMIN" | "SUPER_ADMIN";
  onNavigate: () => void;
}) {
  const [isOpen, setIsOpen] = useState(false);
  // @ts-ignore
  const hasChildren = item.items && item.items.length > 0;
  const isSelfActive = pathname === item.href;
  // @ts-ignore
  const isChildActive = hasChildren && item.items!.some((child) => pathname === child.href || pathname.startsWith(`${child.href}/`));
  const active = isSelfActive || isChildActive || pathname.startsWith(`${item.href}/`);
  const readOnlyForThisRole = item.superAdminOnly && role !== "SUPER_ADMIN";

  useEffect(() => {
    if (isChildActive) setIsOpen(true);
  }, [isChildActive]);

  if (!hasChildren) {
    return (
      <li>
        <Link
          href={item.href}
          onClick={onNavigate}
          title={item.hint}
          aria-current={active ? "page" : undefined}
          className={`flex items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-[13px] ${
            active ? "bg-white/15 font-semibold text-white" : "text-white/60 hover:bg-white/[0.07] hover:text-white"
          }`}
        >
          <span className="truncate">{item.label}</span>
          {readOnlyForThisRole && (
            <span className="shrink-0 rounded bg-white/10 px-1.5 py-0.5 text-[10px] text-white/45">Read</span>
          )}
        </Link>
      </li>
    );
  }

  return (
    <li>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-[13px] transition-colors ${
          active || isOpen ? "bg-white/15 font-semibold text-white" : "text-white/60 hover:bg-white/[0.07] hover:text-white"
        }`}
      >
        <span className="truncate">{item.label}</span>
        <Chevron open={isOpen} />
      </button>
      
      <div
        className={`grid transition-all duration-300 ease-in-out ${
          isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
        }`}
      >
        <div className="overflow-hidden">
          <ul className="pl-3 mt-1 space-y-1">
            {/* @ts-ignore */}
            {item.items!.map((child) => (
              <RecursiveAdminFlyoutItem
                key={child.href}
                item={child}
                pathname={pathname}
                role={role}
                onNavigate={onNavigate}
              />
            ))}
          </ul>
        </div>
      </div>
    </li>
  );
}

function Chevron({ open }: { open: boolean }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 12 12"
      className={`h-3.5 w-3.5 shrink-0 text-white/40 transition-transform duration-300 ${open ? "-rotate-180" : ""}`}
    >
      <path d="M2.5 4.5 L6 8 L9.5 4.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
