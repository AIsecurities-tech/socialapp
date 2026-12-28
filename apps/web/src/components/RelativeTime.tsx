"use client";

import { useEffect, useState } from "react";

/**
 * Renders a timestamp in the viewer's locale and time zone.
 *
 * Server components were calling `date.toLocaleString()`, which formats using
 * the *server's* time zone. On a deployment in a different region every activity
 * row showed the wrong local time with no indication of it.
 *
 * The first paint deliberately emits the stable ISO-derived UTC label so server
 * and client markup match, then upgrades to the local relative string after
 * hydration. That avoids a hydration mismatch while still ending up correct.
 */
export function RelativeTime({ value, className }: { value: string | Date; className?: string }) {
  const iso = typeof value === "string" ? value : value.toISOString();
  const [label, setLabel] = useState<string>(() => iso.slice(0, 16).replace("T", " ") + " UTC");

  useEffect(() => {
    const date = new Date(iso);
    const update = () => setLabel(formatRelative(date));
    update();
    // Cheap refresh so "2 minutes ago" does not go stale on a long-lived page.
    const timer = setInterval(update, 60_000);
    return () => clearInterval(timer);
  }, [iso]);

  return (
    <time dateTime={iso} title={new Date(iso).toLocaleString()} className={className}>
      {label}
    </time>
  );
}

export function formatRelative(date: Date, now: Date = new Date()): string {
  const seconds = Math.round((now.getTime() - date.getTime()) / 1000);
  const future = seconds < 0;
  const abs = Math.abs(seconds);

  if (abs < 45) return future ? "in a moment" : "just now";

  const units: [Intl.RelativeTimeFormatUnit, number][] = [
    ["second", 60],
    ["minute", 60],
    ["hour", 24],
    ["day", 7],
    ["week", 4.345],
    ["month", 12],
    ["year", Number.POSITIVE_INFINITY],
  ];

  let amount = abs;
  for (const [unit, step] of units) {
    if (amount < step) {
      const rtf = new Intl.RelativeTimeFormat(undefined, { numeric: "auto" });
      return rtf.format(future ? Math.round(amount) : -Math.round(amount), unit);
    }
    amount /= step;
  }
  return date.toLocaleDateString();
}