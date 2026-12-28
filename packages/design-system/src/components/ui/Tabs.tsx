import * as React from "react";
import Link from "next/link";
import { cn } from "../../utils/cn";

export interface TabItem {
  id: string;
  label: string;
}

export interface TabsProps extends React.HTMLAttributes<HTMLDivElement> {
  tabs: TabItem[];
  current: string;
  basePath: string;
}

export function Tabs({ tabs, current, basePath, className, ...props }: TabsProps) {
  return (
    <div
      role="tablist"
      aria-label="Section"
      className={cn("mb-6 flex flex-wrap gap-1 border-b border-ink/10", className)}
      {...props}
    >
      {tabs.map((tab) => {
        const active = tab.id === current;
        const href = tab.id === tabs[0].id ? basePath : `${basePath}?tab=${tab.id}`;
        return (
          <Link
            key={tab.id}
            href={href}
            role="tab"
            aria-selected={active}
            className={cn(
              "-mb-px border-b-2 px-4 py-2.5 text-sm font-medium transition-colors",
              active
                ? "border-primary-700 text-primary-900"
                : "border-transparent text-ink-muted hover:text-ink"
            )}
          >
            {tab.label}
          </Link>
        );
      })}
    </div>
  );
}
