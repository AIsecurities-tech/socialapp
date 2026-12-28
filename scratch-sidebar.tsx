"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useState, useRef } from "react";
import { NAV_GROUPS, pathOf, type NavGroup, type NavItem } from "@/lib/navigation";

interface Props {
  onNavigate?: () => void;
  collapsed?: boolean;
  sectionLabel?: string;
}

export function SidebarNav({ onNavigate, collapsed = false, sectionLabel = "Workspace" }: Props) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const currentQuery = searchParams.toString();
  const current = currentQuery ? `${pathname}?${currentQuery}` : pathname;

  const activeGroupId = findActiveGroupId(pathname);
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
    <nav ref={navRef} aria-label="Primary" className={collapsed ? "space-y-1.5" : "space-y-1"}>
      {!collapsed && (
        <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-[0.13em] text-white/35">{sectionLabel}</p>
      )}

      {NAV_GROUPS.map((group) => {
        const isActiveGroup = group.id === activeGroupId;
        const isOpen = !collapsed && expandedId === group.id;
        const isFlyoutOpen = collapsed && flyoutId === group.id;
        const panelId = `nav-group-${group.id}`;
        const hasChildren = group.items && group.items.length > 0;

        if (collapsed) {
          return (
            <CollapsedGroup
              key={group.id}
              group={group}
              isActiveGroup={isActiveGroup}
              current={current}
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
                  isActiveGroup || isOpen
                    ? "border-white/15 bg-white/[0.13] shadow-[0_1px_0_0_hsl(0_0%_100%/0.06)_inset]"
                    : "border-transparent hover:bg-white/[0.07]"
                }`}
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <span
                    aria-hidden="true"
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[15px] transition-colors ${
                      isActiveGroup || isOpen
                        ? "bg-white/15 text-white"
                        : "bg-white/[0.06] text-white/55 group-hover/row:text-white/80"
                    }`}
                  >
                    {group.icon}
                  </span>
                  <span className={`truncate text-sm font-medium ${isActiveGroup || isOpen ? "text-white" : "text-white/70"}`}>
                    {group.label}
                  </span>
                </div>
                <Chevron open={isOpen} />
              </button>
            ) : (
              <Link
                href={group.href}
                onClick={handleNonExpandableClick}
                aria-current={isActiveGroup ? "page" : undefined}
                className={`group/row flex w-full items-center gap-3 rounded-xl border py-2 pl-2 pr-3 text-left transition-colors duration-200 ${
                  isActiveGroup
                    ? "border-white/15 bg-white/[0.13] shadow-[0_1px_0_0_hsl(0_0%_100%/0.06)_inset]"
                    : "border-transparent hover:bg-white/[0.07]"
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[15px] transition-colors ${
                    isActiveGroup
                      ? "bg-white/15 text-white"
                      : "bg-white/[0.06] text-white/55 group-hover/row:text-white/80"
                  }`}
                >
                  {group.icon}
                </span>
                <span className={`truncate text-sm font-medium ${isActiveGroup ? "text-white" : "text-white/70"}`}>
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
                <ul className="relative ml-[1.45rem] mt-0.5 mb-1.5 pl-4">
                  <span
                    aria-hidden="true"
                    className="absolute left-0 top-0 w-px bg-white/15"
                    style={{ height: \`calc(100% - 1.1rem)\` }}
                  />
                  {group.items.map((item) => (
                    <RecursiveNavItem
                      key={`${item.label}::${item.href}`}
                      item={item}
                      current={current}
                      onNavigate={onNavigate}
                    />
                  ))}
                </ul>
              </div>
            </div>
          </div>
        );
      })}
    </nav>
  );
}

function RecursiveNavItem({ item, current, onNavigate }: { item: NavItem; current: string; onNavigate?: () => void }) {
  const [isOpen, setIsOpen] = useState(false);
  const hasChildren = item.items && item.items.length > 0;
  const isSelfActive = item.href === current;
  const isChildActive = hasChildren && item.items!.some((child) => child.href === current);
  const isActive = isSelfActive || isChildActive;
  
  useEffect(() => {
    if (isChildActive) setIsOpen(true);
  }, [isChildActive]);

  if (!hasChildren) {
    return (
      <li className="relative">
        <span aria-hidden="true" className="absolute left-0 top-[1.1rem] h-px w-2.5 bg-white/15" />
        {item.available === false ? (
          <span
            aria-disabled="true"
            title={item.note ?? "Not enabled in this deployment"}
            className="flex items-center justify-between gap-2 rounded-lg px-3 py-[0.45rem] text-[13px] text-white/30"
          >
            <span className="truncate">{item.label}</span>
            <span className="shrink-0 rounded bg-white/10 px-1.5 py-0.5 text-[10px]">Off</span>
          </span>
        ) : (
          <Link
            href={item.href}
            onClick={onNavigate}
            aria-current={isActive ? "page" : undefined}
            className={`block truncate rounded-lg px-3 py-[0.45rem] text-[13px] transition-colors ${
              isActive
                ? "bg-white/[0.14] font-semibold text-white"
                : "text-white/55 hover:bg-white/[0.06] hover:text-white"
            }`}
          >
            {item.label}
          </Link>
        )}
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
          isActive || isOpen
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
          <ul className="relative ml-2 mt-0.5 mb-1.5 pl-3">
            <span
              aria-hidden="true"
              className="absolute left-0 top-0 w-px bg-white/15"
              style={{ height: \`calc(100% - 1.1rem)\` }}
            />
            {item.items!.map((child) => (
              <RecursiveNavItem
                key={`${child.label}::${child.href}`}
                item={child}
                current={current}
                onNavigate={onNavigate}
              />
            ))}
          </ul>
        </div>
      </div>
    </li>
  );
}

function CollapsedGroup({
  group,
  isActiveGroup,
  current,
  isOpen,
  onToggle,
  onNavigate,
}: {
  group: NavGroup;
  isActiveGroup: boolean;
  current: string;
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
            isActiveGroup || isOpen
              ? "bg-white/[0.15] text-white"
              : "bg-white/[0.05] text-white/55 hover:bg-white/10 hover:text-white"
          }`}
        >
          <span aria-hidden="true">{group.icon}</span>
          <span className="sr-only">{group.label}</span>
        </button>
      ) : (
        <Link
          href={group.href}
          onClick={onNavigate}
          title={group.label}
          aria-current={isActiveGroup ? "page" : undefined}
          className={`flex h-11 w-11 items-center justify-center rounded-xl text-[15px] transition-colors ${
            isActiveGroup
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
        <div className="w-56 rounded-xl border border-white/10 bg-primary-900/95 p-2 shadow-2xl backdrop-blur">
          <p className="px-2.5 pb-1.5 pt-1 text-[11px] font-semibold uppercase tracking-wide text-white/40">
            {group.label}
          </p>
          <ul>
            {group.items?.map((item) => (
              <RecursiveFlyoutItem key={`${item.label}::${item.href}`} item={item} current={current} onNavigate={onNavigate} />
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

function RecursiveFlyoutItem({ item, current, onNavigate }: { item: NavItem; current: string; onNavigate: () => void }) {
  const [isOpen, setIsOpen] = useState(false);
  const hasChildren = item.items && item.items.length > 0;
  const isSelfActive = item.href === current;
  const isChildActive = hasChildren && item.items!.some((child) => child.href === current);
  const isActive = isSelfActive || isChildActive;

  useEffect(() => {
    if (isChildActive) setIsOpen(true);
  }, [isChildActive]);

  if (!hasChildren) {
    return (
      <li>
        {item.available === false ? (
          <span className="block rounded-lg px-2.5 py-1.5 text-[13px] text-white/30">{item.label}</span>
        ) : (
          <Link
            href={item.href}
            onClick={onNavigate}
            aria-current={isActive ? "page" : undefined}
            className={`block truncate rounded-lg px-2.5 py-1.5 text-[13px] transition-colors ${
              isActive ? "bg-white/15 font-semibold text-white" : "text-white/60 hover:bg-white/[0.07] hover:text-white"
            }`}
          >
            {item.label}
          </Link>
        )}
      </li>
    );
  }

  return (
    <li>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-[13px] transition-colors ${
          isActive || isOpen ? "bg-white/15 font-semibold text-white" : "text-white/60 hover:bg-white/[0.07] hover:text-white"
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
            {item.items!.map((child) => (
              <RecursiveFlyoutItem key={`${child.label}::${child.href}`} item={child} current={current} onNavigate={onNavigate} />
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

function findActiveGroupId(pathname: string): string | null {
  let bestId: string | null = null;
  let bestLength = -1;

  for (const group of NAV_GROUPS) {
    const candidates = [pathOf(group.href), ...(group.items ? group.items.map((item) => pathOf(item.href)) : [])];
    for (const candidate of candidates) {
      const matches = candidate === pathname || (candidate !== "/dashboard" && pathname.startsWith(`${candidate}/`));
      if (matches && candidate.length > bestLength) {
        bestId = group.id;
        bestLength = candidate.length;
      }
    }
  }

  return bestId;
}
