import * as React from "react";
import { cn } from "../../utils/cn";

export function LoadingBlock({ label = "Loading", className }: { label?: string; className?: string }) {
  return (
    <div aria-label={label} className={cn("space-y-4", className)}>
      <div className="h-24 animate-pulse rounded-xl bg-ink/10" />
      <div className="h-24 animate-pulse rounded-xl bg-ink/10" />
    </div>
  );
}

export function ErrorBlock({ message, onRetry, className }: { message: string; onRetry?: () => void; className?: string }) {
  return (
    <div role="alert" className={cn("rounded-lg border border-error/25 bg-error/10 p-5 text-sm text-error", className)}>
      <p>{message}</p>
      {onRetry && (
        <button type="button" onClick={onRetry} className="mt-3 font-semibold underline underline-offset-2">
          Try again
        </button>
      )}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
  className,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("rounded-xl border border-border bg-surface-raised px-6 py-14 text-center shadow-xs", className)}>
      <h2 className="font-display text-xl font-semibold text-ink">{title}</h2>
      <p className="mx-auto mt-2 max-w-xl text-sm leading-6 text-ink-muted">{description}</p>
      {action && <div className="mt-6 flex justify-center">{action}</div>}
    </div>
  );
}

export function UnavailableState({
  title,
  reason,
  unlocks,
  className,
}: {
  title: string;
  reason: string;
  unlocks?: string;
  className?: string;
}) {
  return (
    <div className={cn("rounded-xl border border-dashed border-border-strong bg-surface-raised p-8", className)}>
      <h2 className="font-display text-lg font-semibold text-ink">{title}</h2>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-ink-muted">{reason}</p>
      {unlocks && (
        <p className="mt-4 rounded-lg border border-border bg-surface-sunken p-3 text-xs leading-5 text-ink-muted">
          <span className="font-semibold text-ink">Enabled by:</span> {unlocks}
        </p>
      )}
    </div>
  );
}
