import React from "react";

export interface AuditLogRowProps {
  action: string;
  actor: string;
  /** Accepts a node so callers can pass a client-rendered <RelativeTime />. */
  timestamp: React.ReactNode;
  dateTime?: string;
  details?: string;
}

export function AuditLogRow({ action, actor, timestamp, dateTime, details }: AuditLogRowProps) {
  return (
    <div className="flex items-start gap-3 border-b border-ink/10 py-3 last:border-0">
      <span aria-hidden="true" className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-primary-700" />
      <div className="min-w-0 flex-1 sm:flex sm:items-start sm:justify-between sm:gap-4">
        <div>
          <p className="text-sm font-medium text-ink">{action} <span className="font-normal text-ink-muted">by {actor}</span></p>
          {details && <p className="mt-1 text-sm text-ink-muted">{details}</p>}
        </div>
        {typeof timestamp === "string" ? (
          <time dateTime={dateTime} className="mt-1 block shrink-0 text-xs text-ink-muted sm:mt-0">
            {timestamp}
          </time>
        ) : (
          <span className="mt-1 block shrink-0 text-xs text-ink-muted sm:mt-0">{timestamp}</span>
        )}
      </div>
    </div>
  );
}
