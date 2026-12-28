"use client";
import { useEffect, useState } from "react";

/**
 * One mechanism for Pause motion on the public site.
 *
 * - The choice lives in localStorage under MOTION_KEY. When storage is blocked
 *   it lives in memory for the rest of the visit.
 * - PauseMotionToggle writes html[data-motion="paused" | "running"]; globals.css
 *   switches every CSS animation and transition off under "paused".
 * - JavaScript loops (rotating panels, count-ups) read useMotionPaused().
 * - prefers-reduced-motion counts as paused.
 */
import { MOTION_EVENT, MOTION_KEY } from "./motion-prepaint";

export { MOTION_EVENT, MOTION_KEY, PREPAINT_STYLE_ID } from "./motion-prepaint";

let memoryChoice: boolean | null = null;

export function readStoredPause(): boolean {
  try {
    const stored = localStorage.getItem(MOTION_KEY);
    if (stored !== null) return stored === "true";
  } catch {
    /* Storage blocked: fall back to memory. */
  }
  return memoryChoice ?? false;
}

export function writeStoredPause(paused: boolean) {
  memoryChoice = paused;
  try {
    localStorage.setItem(MOTION_KEY, String(paused));
  } catch {
    /* Keep the in-memory choice. */
  }
}

export function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

/** True when the page is paused right now (toggle, stored choice or OS setting). */
export function isMotionPaused(): boolean {
  if (typeof document === "undefined") return false;
  const state = document.documentElement.dataset.motion;
  if (state) return state === "paused";
  return prefersReducedMotion() || readStoredPause();
}

/** Subscribes a JavaScript-driven animation to Pause motion. Server render: false. */
export function useMotionPaused(): boolean {
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    const sync = () => setPaused(isMotionPaused());
    sync();
    const media = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    window.addEventListener(MOTION_EVENT, sync);
    media?.addEventListener?.("change", sync);
    return () => {
      window.removeEventListener(MOTION_EVENT, sync);
      media?.removeEventListener?.("change", sync);
    };
  }, []);
  return paused;
}
