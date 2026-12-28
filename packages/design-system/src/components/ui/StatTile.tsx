import * as React from "react";
import { cn } from "../../utils/cn";

export interface StatTileProps extends React.HTMLAttributes<HTMLDivElement> {
  label: string;
  value: number | string;
  limit?: number;
  hint?: string;
}

export function StatTile({ label, value, limit, hint, className, ...props }: StatTileProps) {
  return (
    <div className={cn("rounded-xl border border-border bg-surface-raised p-4 shadow-xs transition-shadow duration-base hover:shadow-sm", className)} {...props}>
      <p className="text-sm font-medium text-ink-muted">{label}</p>
      <p className="mt-2 font-display text-3xl font-semibold text-ink">
        {typeof value === "number" ? value.toLocaleString() : value}
        {typeof limit === "number" && (
          <span className="text-sm font-normal text-ink-muted"> / {limit.toLocaleString()}</span>
        )}
      </p>
      {hint && <p className="mt-1 text-xs text-ink-muted">{hint}</p>}
    </div>
  );
}
