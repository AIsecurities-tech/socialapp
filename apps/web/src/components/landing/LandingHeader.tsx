"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { PauseMotionToggle } from "./PauseMotionToggle";

const SECTION_LINKS = [
  { label: "Product", href: "#watch" },
  { label: "Features", href: "#features" },
  { label: "Examples", href: "#examples" },
  { label: "Pricing", href: "#pricing" },
  { label: "FAQ", href: "#faq" },
];

const MORE_LINKS = [
  { label: "How it works", href: "#how-it-works" },
  { label: "Who it's for", href: "#who" },
  { label: "About", href: "#about" },
  { label: "Contact", href: "#contact" },
];

const itemClass = "flex min-h-11 items-center rounded-lg px-3 text-base font-medium text-ink hover:bg-primary-50 hover:text-primary-700";

/**
 * Sticky public header in three regions: brand | section links | account actions.
 *
 * At 1280px and up it is one row: five section links, then Sign in, Book a demo,
 * See plans and a "More" menu. Below 1280px the section links and Book a demo
 * move into the menu, so nothing wraps and no type shrinks. Sign in and See
 * plans stay together in the bar at every width. The menu also holds the Pause
 * motion switch. Escape closes it and returns focus to its button; so does
 * tabbing or clicking outside it.
 */
export function LandingHeader({ siteName }: { siteName: string }) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    const onPointer = (event: PointerEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(event.target as Node)) setOpen(false);
    };
    const onFocus = (event: FocusEvent) => {
      if (wrapRef.current && event.target instanceof Node && !wrapRef.current.contains(event.target)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("focusin", onFocus);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("focusin", onFocus);
    };
  }, [open]);

  const close = () => setOpen(false);

  return (
    <header className="sticky top-0 z-50 border-b border-ink/10 bg-surface-raised/95 backdrop-blur">
      <nav aria-label="Primary" className="mx-auto flex h-[4.25rem] max-w-6xl items-center justify-between gap-3 px-5 sm:gap-4 sm:px-6">
        {/* Region 1: brand */}
        <Link href="/" className="flex min-h-11 min-w-0 shrink items-center truncate font-display text-xl font-semibold tracking-tight text-primary-900 sm:text-2xl">
          {siteName}
        </Link>

        {/* Region 2: section navigation (in the menu below 1280px) */}
        <ul className="hidden items-center gap-1 xl:flex">
          {SECTION_LINKS.map((link) => (
            <li key={link.href}>
              <a href={link.href} className="flex min-h-11 items-center rounded-lg px-3.5 text-[15px] font-medium text-ink-muted transition-colors hover:text-primary-700">
                {link.label}
              </a>
            </li>
          ))}
        </ul>

        {/* Region 3: account actions. Sign in and See plans always sit together. */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <Link href="/login" className="flex min-h-11 items-center rounded-lg px-2 text-[15px] font-medium text-ink hover:text-primary-700 sm:px-3">
            Sign in
          </Link>
          <a href="#book-demo" className="hidden min-h-11 items-center rounded-lg border border-ink/20 px-4 text-[15px] font-semibold text-ink transition-colors hover:border-primary-700 hover:text-primary-700 xl:flex">
            Book a demo
          </a>
          <a href="#pricing" className="flex min-h-11 items-center whitespace-nowrap rounded-lg bg-primary-700 px-3 text-[15px] font-semibold text-white transition-colors hover:bg-primary-900 sm:px-4">
            See plans
          </a>

          <div ref={wrapRef} className="relative">
            <button
              ref={buttonRef}
              type="button"
              aria-expanded={open}
              aria-controls="landing-menu"
              onClick={() => setOpen((value) => !value)}
              className="flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-lg border border-ink/20 px-3 text-[15px] font-medium text-ink hover:border-primary-700"
            >
              <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M4 7h16M4 12h16M4 17h16" />
              </svg>
              <span className="sr-only sm:not-sr-only xl:sr-only">Menu</span>
              <span className="sr-only xl:not-sr-only">More</span>
            </button>

            {/* Kept in the DOM (hidden) so the motion switch always applies the stored choice. */}
            <div
              id="landing-menu"
              hidden={!open}
              className="absolute right-0 top-full z-50 mt-2 max-h-[calc(100vh-5.5rem)] w-[min(20rem,calc(100vw-2.5rem))] overflow-y-auto rounded-2xl border border-ink/10 bg-surface-raised p-2 shadow-lg"
            >
              <ul className="xl:hidden">
                {SECTION_LINKS.map((link) => (
                  <li key={link.href}><a href={link.href} onClick={close} className={itemClass}>{link.label}</a></li>
                ))}
              </ul>
              <ul className="mt-1 border-t border-ink/10 pt-1 xl:mt-0 xl:border-t-0 xl:pt-0">
                {MORE_LINKS.map((link) => (
                  <li key={link.href}><a href={link.href} onClick={close} className={itemClass}>{link.label}</a></li>
                ))}
                <li className="xl:hidden"><a href="#book-demo" onClick={close} className={itemClass}>Book a demo</a></li>
              </ul>
              <div className="mt-1 border-t border-ink/10 pt-1">
                <PauseMotionToggle />
              </div>
            </div>
          </div>
        </div>
      </nav>
    </header>
  );
}
