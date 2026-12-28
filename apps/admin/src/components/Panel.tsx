"use client";

import Link from "next/link";
import { ReactNode } from "react";

export function PanelHeader({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow: string;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <p className="text-sm font-medium text-primary-500">{eyebrow}</p>
        <h1 className="mt-1 font-display text-3xl font-semibold">{title}</h1>
        {description && <p className="mt-2 max-w-3xl text-sm leading-6 text-ink-muted">{description}</p>}
      </div>
      {action}
    </header>
  );
}

export function PanelTabs({
  tabs,
  current,
  basePath,
}: {
  tabs: { id: string; label: string }[];
  current: string;
  basePath: string;
}) {
  return (
    <div role="tablist" aria-label="Section" className="mt-6 flex flex-wrap gap-1 border-b border-white/10">
      {tabs.map((tab) => {
        const active = tab.id === current;
        const href = tab.id === tabs[0].id ? basePath : `${basePath}?tab=${tab.id}`;
        return (
          <Link
            key={tab.id}
            href={href}
            role="tab"
            aria-selected={active}
            className={`-mb-px border-b-2 px-4 py-2.5 text-sm font-medium ${
              active ? "border-accent text-ink" : "border-transparent text-ink-muted hover:text-ink"
            }`}
          >
            {tab.label}
          </Link>
        );
      })}
    </div>
  );
}

export function PanelError({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="mt-6 rounded-lg border border-error/30 bg-error/10 p-4 text-sm text-red-200">
      {message}
      {onRetry && (
        <button type="button" onClick={onRetry} className="ml-3 font-semibold underline">
          Retry
        </button>
      )}
    </div>
  );
}

export function PanelNotice({ message, tone }: { message: string; tone: "success" | "error" }) {
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={`mt-6 rounded-lg border p-4 text-sm ${
        tone === "success" ? "border-success/30 bg-success/10 text-emerald-200" : "border-error/30 bg-error/10 text-red-200"
      }`}
    >
      {message}
    </div>
  );
}

export function PanelLoading({ label = "Loading" }: { label?: string }) {
  return <div className="mt-8 h-40 animate-pulse rounded-xl bg-white/5" aria-label={label} />;
}

export function PanelEmpty({ title, description }: { title: string; description: string }) {
  return (
    <div className="mt-8 rounded-xl border border-dashed border-white/15 bg-white/[0.02] p-8">
      <h2 className="font-display text-lg font-semibold">{title}</h2>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-ink-muted">{description}</p>
    </div>
  );
}

export function Metric({ label, value, hint, highlight }: { label: string; value: string | number; hint?: string; highlight?: boolean }) {
  return (
    <article className={`card-surface p-5 ${highlight ? "ring-1 ring-accent" : ""}`}>
      <p className="text-xs font-medium text-ink-muted">{label}</p>
      <p className="mt-2 font-display text-2xl font-semibold">
        {typeof value === "number" ? value.toLocaleString() : value}
      </p>
      {hint && <p className="mt-1 text-xs text-ink-muted">{hint}</p>}
    </article>
  );
}

export function DataTable({
  columns,
  caption,
  children,
  minWidth = 640,
}: {
  columns: string[];
  caption: string;
  children: ReactNode;
  minWidth?: number;
}) {
  return (
    <div className="mt-4 overflow-x-auto rounded-xl border border-white/10">
      <table className="w-full text-left text-sm" style={{ minWidth }}>
        <caption className="sr-only">{caption}</caption>
        <thead className="bg-white/5 text-xs text-ink-muted">
          <tr>
            {columns.map((column) => (
              <th key={column} scope="col" className="p-3 font-semibold">
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

export function StatusPill({ value, tone }: { value: string; tone: "ok" | "warn" | "bad" | "muted" }) {
  const classes = {
    ok: "bg-success/15 text-emerald-300",
    warn: "bg-warning/15 text-amber-300",
    bad: "bg-error/15 text-red-300",
    muted: "bg-white/10 text-ink-muted",
  }[tone];
  return <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${classes}`}>{value}</span>;
}
