"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { activeHref, findActiveGroupId, hasMultipleDestinations, NAV_GROUPS, type NavGroup, type NavItem } from "@/lib/navigation";
import {
  BarChart3,
  CalendarDays,
  ChevronDown,
  CreditCard,
  Home,
  LayoutGrid,
  Palette,
  PenSquare,
  Settings,
  Share2,
  Sparkles,
  Workflow,
  type LucideIcon,
} from "lucide-react";

/**
 * navigation.ts is a plain .ts module so it cannot hold JSX. It names a lucide
 * icon and this map resolves it. A missing name falls back to LayoutGrid.
 */
const NAV_ICONS: Record<string, LucideIcon> = {
  Home,
  Sparkles,
  Palette,
  PenSquare,
  LayoutGrid,
  CalendarDays,
  Workflow,
  Share2,
  BarChart3,
  CreditCard,
  Settings,
};

const FOCUS = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 focus-visible:ring-offset-0";

function NavIcon({ name, className }: { name: string; className?: string }) {
  const Glyph = NAV_ICONS[name] ?? LayoutGrid;
  return <Glyph className={className} strokeWidth={1.75} aria-hidden="true" />;
}

interface Props {
  onNavigate?: () => void;
  collapsed?: boolean;
  sectionLabel?: string;
}

export function SidebarNav({ onNavigate, collapsed = false, sectionLabel = "Workspace" }: Props) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const current = activeHref(pathname, new URLSearchParams(searchParams.toString()));
  const activeGroupId = findActiveGroupId(pathname);
  const [expandedId, setExpandedId] = useState<string | null>(activeGroupId);
  const [flyoutId, setFlyoutId] = useState<string | null>(null);
  const navRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (activeGroupId) setExpandedId(activeGroupId);
    setFlyoutId(null);
  }, [activeGroupId, current]);

  useEffect(() => {
    if (!flyoutId) return;
    function onPointerDown(event: MouseEvent) {
      if (navRef.current && !navRef.current.contains(event.target as Node)) setFlyoutId(null);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setFlyoutId(null);
        navRef.current?.querySelector<HTMLElement>("[data-flyout-trigger][aria-expanded='true']")?.focus();
      }
    }
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [flyoutId]);

  return (
    <nav ref={navRef} aria-label="Primary" className={collapsed ? "space-y-1.5" : "space-y-1"}>
      {!collapsed && (
        <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-[0.13em] text-white/50">{sectionLabel}</p>
      )}
      {NAV_GROUPS.map((group) => {
        const isActiveGroup = group.id === activeGroupId;
        const expandable = hasMultipleDestinations(group);
        if (collapsed) {
          return (
            <CollapsedGroup
              key={group.id}
              group={group}
              expandable={expandable}
              isActiveGroup={isActiveGroup}
              current={current}
              isOpen={flyoutId === group.id}
              onToggle={() => setFlyoutId((prev) => (prev === group.id ? null : group.id))}
              onNavigate={() => {
                setFlyoutId(null);
                onNavigate?.();
              }}
            />
          );
        }
        const isOpen = expandedId === group.id;
        const panelId = `nav-group-${group.id}`;
        const rowClass = `group/row flex w-full items-center gap-3 rounded-xl border py-2 pl-2 pr-3 text-left transition-colors duration-200 ${FOCUS} ${
          isActiveGroup ? "border-white/15 bg-white/[0.13]" : "border-transparent hover:bg-white/[0.07]"
        }`;
        const rowInner = (
          <>
            <span
              aria-hidden="true"
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors ${
                isActiveGroup ? "bg-white/15 text-white" : "bg-white/[0.06] text-white/70 group-hover/row:text-white"
              }`}
            >
              <NavIcon name={group.icon} className="h-5 w-5" />
            </span>
            <span className={`min-w-0 flex-1 truncate text-sm font-medium ${isActiveGroup ? "text-white" : "text-white/80"}`}>
              {group.label}
            </span>
          </>
        );
        return (
          <div key={group.id}>
            {expandable ? (
              <button
                type="button"
                onClick={() => setExpandedId((prev) => (prev === group.id ? null : group.id))}
                aria-expanded={isOpen}
                aria-controls={panelId}
                className={rowClass}
              >
                {rowInner}
                <ChevronDown
                  aria-hidden="true"
                  className={`h-3.5 w-3.5 shrink-0 text-white/50 transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`}
                />
              </button>
            ) : (
              <Link
                href={group.href}
                onClick={onNavigate}
                aria-current={current === group.href ? "page" : undefined}
                className={rowClass}
              >
                {rowInner}
              </Link>
            )}
            {expandable && isOpen && (
              <div id={panelId} className="relative ml-[1.45rem] mb-1.5 mt-0.5 pl-4">
                <span aria-hidden="true" className="absolute bottom-3 left-0 top-0 w-px bg-white/15" />
                <ul>
                  {group.items.map((item) => (
                    <SubItem key={`${item.label}::${item.href}`} item={item} current={current} onNavigate={onNavigate} />
                  ))}
                </ul>
              </div>
            )}
          </div>
        );
      })}
    </nav>
  );
}

function SubItem({ item, current, onNavigate, flat = false }: { item: NavItem; current: string; onNavigate?: () => void; flat?: boolean }) {
  const isActive = item.href === current;
  return (
    <li className="relative">
      {!flat && <span aria-hidden="true" className="absolute left-[-1rem] top-[1.1rem] h-px w-2.5 bg-white/15" />}
      {item.available === false ? (
        <span
          aria-disabled="true"
          title={item.note ?? "Not enabled in this deployment"}
          className="flex items-center justify-between gap-2 rounded-lg px-3 py-[0.45rem] text-[13px] text-white/45"
        >
          <span className="truncate">{item.label}</span>
          <span className="shrink-0 rounded bg-white/10 px-1.5 py-0.5 text-[10px]">Off</span>
        </span>
      ) : (
        <Link
          href={item.href}
          onClick={onNavigate}
          aria-current={isActive ? "page" : undefined}
          className={`block truncate rounded-lg px-3 py-[0.45rem] text-[13px] transition-colors ${FOCUS} ${
            isActive ? "bg-white/[0.14] font-semibold text-white" : "text-white/70 hover:bg-white/[0.06] hover:text-white"
          }`}
        >
          {item.label}
        </Link>
      )}
    </li>
  );
}

function CollapsedGroup({
  group,
  expandable,
  isActiveGroup,
  current,
  isOpen,
  onToggle,
  onNavigate,
}: {
  group: NavGroup;
  expandable: boolean;
  isActiveGroup: boolean;
  current: string;
  isOpen: boolean;
  onToggle: () => void;
  onNavigate: () => void;
}) {
  const buttonClass = `peer flex h-11 w-11 items-center justify-center rounded-xl transition-colors ${FOCUS} ${
    isActiveGroup || isOpen ? "bg-white/[0.15] text-white" : "bg-white/[0.05] text-white/70 hover:bg-white/10 hover:text-white"
  }`;
  return (
    <div className="relative">
      {expandable ? (
        <button
          type="button"
          onClick={onToggle}
          data-flyout-trigger
          aria-label={group.label}
          aria-expanded={isOpen}
          aria-haspopup="true"
          className={buttonClass}
        >
          <NavIcon name={group.icon} className="h-5 w-5" />
        </button>
      ) : (
        <Link
          href={group.href}
          onClick={onNavigate}
          aria-label={group.label}
          aria-current={current === group.href ? "page" : undefined}
          className={buttonClass}
        >
          <NavIcon name={group.icon} className="h-5 w-5" />
        </Link>
      )}
      {!isOpen && (
        <span
          role="tooltip"
          className="pointer-events-none invisible absolute left-full top-1/2 z-50 ml-3 -translate-y-1/2 whitespace-nowrap rounded-md bg-ink px-2.5 py-1 text-xs font-medium text-surface opacity-0 shadow-lg transition-opacity peer-hover:visible peer-hover:opacity-100 peer-focus-visible:visible peer-focus-visible:opacity-100"
        >
          {group.label}
        </span>
      )}
      {expandable && isOpen && (
        <div className="absolute left-full top-0 z-50 pl-3">
          <div className="w-56 rounded-xl border border-white/10 bg-primary-900 p-2 shadow-2xl">
            <p className="px-2.5 pb-1.5 pt-1 text-[11px] font-semibold uppercase tracking-wide text-white/60">{group.label}</p>
            <ul>
              {group.items.map((item) => (
                <SubItem key={`${item.label}::${item.href}`} item={item} current={current} onNavigate={onNavigate} flat />
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
