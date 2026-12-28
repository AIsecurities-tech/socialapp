"use client";

import Link from "next/link";
import { Plus } from "lucide-react";

/**
 * Header actions.
 *
 * The Create button used `bg-primary-600`, a stop that did not exist in the
 * Tailwind preset, so the class compiled to nothing and the button rendered as
 * white text on the white header — invisible. The stop exists now, and the
 * foreground uses --primary-fg, which the theme builder flips to a dark colour
 * when an operator picks a light brand colour.
 */
export function GlobalUX() {
  return (
    <div className="flex items-center gap-2 sm:gap-4">
      <Link
        href="/dashboard/create"
        className="inline-flex items-center gap-1.5 rounded-lg bg-primary-700 px-3 py-2 text-sm font-semibold text-[hsl(var(--primary-fg))] shadow-xs transition-colors duration-fast hover:bg-primary-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
      >
        <Plus className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
        Create
      </Link>
    </div>
  );
}