"use client";
import { useEffect, useState } from "react";
import { MOTION_EVENT, PREPAINT_STYLE_ID, readStoredPause, writeStoredPause } from "./motion";

/**
 * Labelled switch that stops every CSS animation and transition, the
 * JavaScript-driven rotations (via useMotionPaused) and every <video>.
 *
 * The choice is stored in localStorage when allowed and in memory otherwise
 * (see ./motion), and applied as data-motion on <html>; globals.css does the
 * rest. A stored "paused" is applied before first paint by the inline script
 * in app/layout.tsx; this component takes over from it after hydration.
 *
 * Keep this mounted even when its menu is closed (the header hides the panel
 * with the `hidden` attribute), otherwise the stored choice would not be applied.
 */
export function PauseMotionToggle() {
  const [choice, setChoice] = useState<boolean | null>(null);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduced(media.matches);
    sync();
    media.addEventListener("change", sync);
    setChoice(readStoredPause());
    return () => media.removeEventListener("change", sync);
  }, []);

  const paused = reduced || choice === true;

  useEffect(() => {
    if (choice === null) return;
    const root = document.documentElement;
    root.dataset.motion = paused ? "paused" : "running";
    document.getElementById(PREPAINT_STYLE_ID)?.remove();
    window.dispatchEvent(new CustomEvent(MOTION_EVENT, { detail: { paused } }));
    if (!paused) return;

    const stop = (video: HTMLVideoElement) => {
      video.pause();
      video.autoplay = false;
    };
    document.querySelectorAll("video").forEach(stop);
    const onPlay = (event: Event) => {
      if (event.target instanceof HTMLVideoElement) stop(event.target);
    };
    // "play" does not bubble; capture catches videos added later too.
    document.addEventListener("play", onPlay, true);
    return () => document.removeEventListener("play", onPlay, true);
    // The data-motion attribute is left in place on unmount so the choice
    // still applies after a client-side navigation (e.g. to /login).
  }, [choice, paused]);

  return (
    <button
      type="button"
      role="switch"
      aria-checked={paused}
      aria-disabled={reduced || undefined}
      disabled={choice === null}
      title={reduced ? "Motion is paused by your system setting" : undefined}
      className="flex min-h-11 w-full items-center justify-between gap-4 rounded-lg px-3 text-left text-base font-medium text-ink hover:bg-primary-50 disabled:opacity-60"
      onClick={() => {
        if (reduced) return;
        const next = !choice;
        setChoice(next);
        writeStoredPause(next);
      }}
    >
      <span>
        Pause motion
        {reduced && <span className="block text-xs font-normal text-ink-muted">On, from your system setting</span>}
      </span>
      <span
        aria-hidden="true"
        className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${paused ? "bg-primary-700" : "bg-ink/25"}`}
      >
        <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-[left] ${paused ? "left-[22px]" : "left-0.5"}`} />
      </span>
    </button>
  );
}
