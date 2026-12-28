"use client";

import { useState } from "react";
import Link from "next/link";

/**
 * The support prompt in the corner of the auth pages.
 *
 * Deliberately not a live chat widget. There is no chat backend and no agent on
 * the other end, so presenting a message box would invite people to type into a
 * void. Expanding it routes to the contact form, which is real and persists to
 * `ContactRequest`.
 */
export function SupportBubble() {
  const [open, setOpen] = useState(false);

  return (
    <div className="relative">
      {open && (
        <div
          id="support-details"
          className="absolute bottom-full left-0 mb-3 w-72 rounded-2xl border border-white/15 bg-primary-900/95 p-4 shadow-2xl backdrop-blur"
        >
          <p className="text-sm font-semibold text-white">Questions before you sign in?</p>
          <p className="mt-1.5 text-xs leading-5 text-white/65">
            There is no live chat on this deployment, so a message here would go unanswered. The contact form reaches us properly and
            we reply by email.
          </p>
          <Link
            href="/#contact"
            className="mt-3 inline-flex rounded-lg bg-accent px-3.5 py-2 text-xs font-semibold text-white transition-[filter] hover:brightness-110"
          >
            Open the contact form
          </Link>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((visible) => !visible)}
        aria-expanded={open}
        aria-controls="support-details"
        className="flex items-center gap-3 rounded-full border border-white/15 bg-white/10 py-2 pl-2 pr-5 text-left backdrop-blur-sm transition-colors hover:bg-white/15"
      >
        <span
          aria-hidden="true"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent font-display text-sm font-bold text-white"
        >
          SA
        </span>
        <span className="min-w-0">
          <span className="block text-sm font-semibold text-white">Need a hand?</span>
          <span className="block truncate text-xs text-white/60">Reach the team before you sign in</span>
        </span>
      </button>
    </div>
  );
}
