"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";

const FILTERS = [
  { id: "", label: "All" },
  { id: "DRAFT", label: "Drafts" },
  { id: "REVIEW", label: "Review" },
  { id: "APPROVED", label: "Approved" },
  { id: "SCHEDULED", label: "Scheduled" },
  { id: "PUBLISHED", label: "Published" },
  // Present in the sidebar, so it needs a tab here too. ARCHIVED is deliberately
  // absent: it is not a value in the PostStatus enum, so filtering by it can
  // never match anything.
  { id: "FAILED", label: "Failed" },
];

export function ContentTabs({ countsMap }: { countsMap: Record<string, number> }) {
  const searchParams = useSearchParams();
  const currentStatus = searchParams.get("status")?.toUpperCase() || "";

  return (
    <div className="mb-6 flex flex-wrap gap-1 border-b border-border">
      {FILTERS.map((filter) => {
        const active = filter.id === currentStatus;
        const href = filter.id ? `/dashboard/content?status=${filter.id}` : "/dashboard/content";
        const count = filter.id ? countsMap[filter.id] : Object.values(countsMap).reduce((sum, value) => sum + value, 0);
        
        return (
          <Link
            key={filter.label}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`-mb-px border-b-2 px-4 py-2.5 text-sm font-medium ${
              active ? "border-primary-700 text-primary-900" : "border-transparent text-ink-muted hover:text-ink"
            }`}
          >
            {filter.label}
            <span className="ml-1.5 text-xs text-ink-muted">{count ?? 0}</span>
          </Link>
        );
      })}
    </div>
  );
}
