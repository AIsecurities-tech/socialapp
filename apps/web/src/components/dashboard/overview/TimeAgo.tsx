"use client";
import { useEffect, useState } from "react";
import { formatRelative } from "@/components/RelativeTime";

/**
 * Same behaviour as RelativeTime, but the tooltip is only set after mount.
 * RelativeTime renders `toLocaleString()` in the title during SSR, which uses the
 * server's time zone and triggers a hydration mismatch in the browser.
 */
export function TimeAgo({ value, className }: { value: string | Date; className?: string }) {
  const iso = typeof value === "string" ? value : value.toISOString();
  const [label, setLabel] = useState(() => iso.slice(0, 16).replace("T", " ") + " UTC");
  const [title, setTitle] = useState<string | undefined>(undefined);
  useEffect(() => {
    const date = new Date(iso);
    const update = () => setLabel(formatRelative(date));
    update();
    setTitle(date.toLocaleString());
    const timer = setInterval(update, 60_000);
    return () => clearInterval(timer);
  }, [iso]);
  return (
    <time dateTime={iso} title={title} className={className}>
      {label}
    </time>
  );
}
