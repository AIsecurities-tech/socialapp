"use client";
import { useEffect, useState } from "react";

/**
 * Greeting and date use the viewer's clock and time zone. The first paint is a
 * stable server-safe value ("Welcome back"), then it upgrades after mount so
 * server and client markup match.
 */
export function Greeting({ name }: { name: string }) {
  const [state, setState] = useState<{ hello: string; date: string } | null>(null);
  useEffect(() => {
    const now = new Date();
    const hour = now.getHours();
    const hello = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
    const date = new Intl.DateTimeFormat(undefined, { weekday: "long", month: "long", day: "numeric" }).format(now);
    setState({ hello, date });
  }, []);
  return (
    <div>
      <h1 className="font-display text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
        {state?.hello ?? "Welcome back"}, {name}
      </h1>
      <p className="mt-1 min-h-5 text-sm text-ink-muted" suppressHydrationWarning>
        {state?.date ?? "\u00A0"}
      </p>
    </div>
  );
}
