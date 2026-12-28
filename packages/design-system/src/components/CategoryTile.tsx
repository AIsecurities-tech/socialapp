import React from "react";

export interface CategoryTileProps {
  id?: string;
  name: string;
  desc: string;
  icon: React.ReactNode;
  comingSoon?: boolean;
  href?: string;
  onClick?: () => void;
}

export function CategoryTile({ id, name, desc, icon, comingSoon = false, href, onClick }: CategoryTileProps) {
  const descriptionId = id ? `${id}-description` : undefined;
  const className = [
    "group relative block w-full overflow-hidden rounded-lg border bg-surface p-5 text-left",
    "transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2",
    comingSoon
      ? "cursor-not-allowed border-ink/10 opacity-60"
      : "border-ink/15 hover:border-primary-700 hover:bg-primary-50",
  ].join(" ");

  const content = (
    <>
      {!comingSoon && (
        <span aria-hidden="true" className="absolute inset-y-0 left-0 w-1 bg-primary-700 opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100" />
      )}
      <span className="flex items-start gap-4">
        <span aria-hidden="true" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-ink/5 text-xl text-primary-700 group-hover:bg-primary-100">
          {icon}
        </span>
        <span className="min-w-0">
          <span className="block font-semibold text-ink">{name}</span>
          <span id={descriptionId} className="mt-1 block text-sm leading-5 text-ink-muted">{desc}</span>
          {comingSoon && (
            <span className="mt-3 inline-flex rounded bg-ink/10 px-2 py-0.5 text-xs font-medium text-ink-muted">Coming soon</span>
          )}
        </span>
      </span>
    </>
  );

  if (href && !comingSoon) {
    return <a id={id} href={href} aria-describedby={descriptionId} className={className}>{content}</a>;
  }
  if (onClick) {
    return <button id={id} type="button" disabled={comingSoon} onClick={onClick} aria-describedby={descriptionId} className={className}>{content}</button>;
  }
  return <div id={id} aria-disabled={comingSoon || undefined} className={className}>{content}</div>;
}
