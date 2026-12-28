"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { pickPrice, type Currency } from "../../lib/public-plans";
import { useMotionPaused } from "./motion";

/* ------------------------------------------------- platform integrations ---- */

interface Platform {
  name: string;
  /** Letter mark plus tint — deliberately not a reproduction of any brand logo. */
  mark: string;
  tint: string;
  formats: string[];
  generation: string;
  publishing: string;
}

const PLATFORMS: Platform[] = [
  {
    name: "Instagram",
    mark: "IG",
    tint: "from-pink-500/20 to-orange-400/20",
    formats: ["Feed posts", "Carousels", "Reels", "Stories"],
    generation: "Captions, carousels, reel scripts, and 1:1 / 4:5 / 9:16 imagery.",
    publishing: "Needs an approved Meta app and a verified sandbox publish.",
  },
  {
    name: "Facebook",
    mark: "FB",
    tint: "from-blue-500/20 to-indigo-500/20",
    formats: ["Page posts", "Link posts", "Offers"],
    generation: "Longer-form posts, offers, and event copy with local context.",
    publishing: "Needs an approved Meta app and a verified sandbox publish.",
  },
  {
    name: "LinkedIn",
    mark: "IN",
    tint: "from-sky-600/20 to-cyan-500/20",
    formats: ["Posts", "Documents", "Articles"],
    generation: "Authority posts, multi-slide documents, and professional tone.",
    publishing: "Needs a reviewed LinkedIn app with post permissions.",
  },
  {
    name: "X",
    mark: "X",
    tint: "from-slate-600/20 to-slate-800/20",
    formats: ["Posts", "Threads"],
    generation: "Short posts and threads with tightened hooks.",
    publishing: "Needs an X developer app on a write-capable tier.",
  },
  {
    name: "TikTok",
    mark: "TT",
    tint: "from-teal-400/20 to-rose-500/20",
    formats: ["Video", "Captions"],
    generation: "Platform-native scripts, hooks, subtitles, and cover text.",
    publishing: "Needs TikTok content-posting approval.",
  },
  {
    name: "Pinterest",
    mark: "PN",
    tint: "from-red-500/20 to-rose-400/20",
    formats: ["Pins", "Boards"],
    generation: "Pin descriptions and vertical 9:16 creative.",
    publishing: "Needs a reviewed Pinterest app.",
  },
];

export function IntegrationsShowcase() {
  const [mode, setMode] = useState<"generation" | "publishing">("generation");
  const [openName, setOpenName] = useState<string>(PLATFORMS[0].name);

  return (
    <div className="mt-8">
      <div
        role="tablist"
        aria-label="Integration capability"
        className="inline-flex rounded-full border border-ink/15 bg-surface p-1"
      >
        {(["generation", "publishing"] as const).map((option) => (
          <button
            key={option}
            type="button"
            role="tab"
            aria-selected={mode === option}
            onClick={() => setMode(option)}
            className={`rounded-full px-4 py-2 text-sm font-semibold capitalize transition-colors ${
              mode === option ? "bg-primary-900 text-white" : "text-ink-muted hover:text-ink"
            }`}
          >
            {option === "generation" ? "Content generation" : "Direct publishing"}
          </button>
        ))}
      </div>

      <p className="mt-4 max-w-2xl text-sm leading-6 text-ink-muted">
        {mode === "generation"
          ? "Generation works for every platform below today — SocialApp writes and sizes for each one's formats."
          : "Publishing is switched on per platform only after a reviewed app and a verified sandbox publish. Until then, approved content is exported manually."}
      </p>

      <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {PLATFORMS.map((platform) => {
          const available = mode === "generation";
          const open = openName === platform.name;
          return (
            <article
              key={platform.name}
              onMouseEnter={() => setOpenName(platform.name)}
              className={`lift sweep-host cursor-default rounded-xl border bg-surface-raised p-5 ${
                open ? "border-primary-700 shadow-sm" : "border-ink/15"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <span
                  aria-hidden="true"
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br ${platform.tint} font-display text-xs font-bold text-ink`}
                >
                  {platform.mark}
                </span>
                <span
                  className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                    available ? "bg-success/10 text-success" : "bg-ink/[0.07] text-ink-muted"
                  }`}
                >
                  {available ? "Available" : "Not configured"}
                </span>
              </div>

              <h3 className="mt-3.5 font-semibold text-ink">{platform.name}</h3>
              <p className="mt-1.5 min-h-[3rem] text-sm leading-6 text-ink-muted">
                {available ? platform.generation : platform.publishing}
              </p>

              <ul className="mt-3 flex flex-wrap gap-1.5">
                {platform.formats.map((format) => (
                  <li key={format} className="rounded-full border border-ink/10 bg-surface px-2.5 py-0.5 text-[11px] text-ink-muted">
                    {format}
                  </li>
                ))}
              </ul>
            </article>
          );
        })}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------- pricing ---- */

type Plan = ReturnType<typeof import("../../lib/public-plans").formatPublicPlan>;

const PLAN_ROWS: { label: string; key: keyof Plan }[] = [
  { label: "Monthly credits", key: "credits" },
  { label: "Text generations", key: "copy" },
  { label: "Image generations", key: "images" },
  { label: "Video assets", key: "videos" },
  { label: "Brands", key: "brands" },
  { label: "Team members", key: "people" },
  { label: "Platforms", key: "platforms" },
];

export function PricingPlans({ plans }: { plans: Plan[] }) {
  const [view, setView] = useState<"cards" | "compare">("cards");
  // Server and first client render show INR so the page works without JS; a saved choice applies after hydration.
  const [currency, setCurrency] = useState<Currency>("INR");
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("socialapp.currency");
      if (saved === "USD" || saved === "INR") setCurrency(saved);
    } catch {
      // Storage can be blocked; INR stays selected.
    }
  }, []);
  function chooseCurrency(next: Currency) {
    setCurrency(next);
    try {
      window.localStorage.setItem("socialapp.currency", next);
    } catch {
      // Not persisted; the choice still applies for this visit.
    }
  }
  if (!plans.length) return <p className="mt-6">No paid plans are currently listed. <a className="underline" href="#contact">Contact us about pricing.</a></p>;

  return (
    <div className="mt-8 flex flex-col items-center w-full">
      <div role="tablist" aria-label="Pricing layout" className="inline-flex rounded-full border border-ink/15 bg-surface-raised p-1">
        {(["cards", "compare"] as const).map((option) => (
          <button
            key={option}
            type="button"
            role="tab"
            aria-selected={view === option}
            onClick={() => setView(option)}
            className={`rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
              view === option ? "bg-primary-900 text-white" : "text-ink-muted hover:text-ink"
            }`}
          >
            {option === "cards" ? "Plan cards" : "Compare all"}
          </button>
        ))}
      </div>

      <div role="group" aria-label="Currency" className="mt-4 inline-flex rounded-full border border-ink/15 bg-surface-raised p-1">
        {(["INR", "USD"] as const).map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={currency === option}
            onClick={() => chooseCurrency(option)}
            className={`rounded-full px-4 py-1.5 text-sm font-semibold transition-colors ${
              currency === option ? "bg-primary-900 text-white" : "text-ink-muted hover:text-ink"
            }`}
          >
            {option === "INR" ? "INR (₹)" : "USD ($)"}
          </button>
        ))}
      </div>
      {view === "cards" ? (
        <div className="mt-7 grid gap-6 w-full max-w-5xl md:grid-cols-3">
          {plans.map((plan) => (
            <article
              key={plan.name}
              className={`lift relative flex flex-col rounded-xl border p-6 ${
                plan.highlight
                  ? "border-accent bg-surface-raised shadow-lg ring-1 ring-accent/25"
                  : "border-ink/15 bg-surface-raised"
              }`}
            >
              {plan.highlight && (
                <span className="absolute -top-3 left-6 rounded-full bg-accent px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-white">
                  Most popular
                </span>
              )}
              <h3 className="font-display text-xl font-semibold text-primary-900">{plan.name}</h3>
              <p className="mt-4 font-display text-4xl font-semibold tracking-tight text-ink">
                {pickPrice(plan, currency).amount}
                <span className="text-sm font-normal text-ink-muted">/mo</span>
              </p>
              <p className="mt-1 text-xs text-ink-muted">{pickPrice(plan, currency).note}</p>

              <ul className="mt-5 flex-1 space-y-2 border-t border-ink/10 pt-5 text-sm">
                <PlanLine label={`${plan.credits} credits a month`} on />
                <PlanLine label={`${plan.copy} text generations`} on />
                <PlanLine label={`${plan.images} image generations`} on />
                <PlanLine label={`${plan.brands} ${plan.brands === "1" ? "brand" : "brands"}`} on />
                <PlanLine label={`${plan.people} ${plan.people === "1" ? "seat" : "seats"}`} on />
                <PlanLine label="Automation recipes" on={plan.automation} />
                <PlanLine label="Advanced AI models" on={plan.advancedAi} />
              </ul>

              <Link
                href={plan.href}
                className={`mt-6 rounded-lg px-4 py-2.5 text-center text-sm font-semibold transition-colors ${
                  plan.highlight
                    ? "bg-accent text-white hover:brightness-110"
                    : "bg-primary-100 text-primary-900 hover:bg-primary-700 hover:text-white"
                }`}
              >
                Choose {plan.name}
              </Link>
            </article>
          ))}
        </div>
      ) : (
        <div className="mt-7 w-full max-w-5xl overflow-x-auto rounded-xl border border-ink/15 bg-surface-raised">
          <table className="w-full min-w-[760px] border-collapse text-left text-sm">
            <caption className="sr-only">Plan comparison</caption>
            <thead>
              <tr className="border-b border-ink/15 bg-primary-900 text-white">
                <th scope="col" className="px-5 py-4 font-semibold">Plan</th>
                {plans.map((plan) => (
                  <th key={plan.name} scope="col" className="px-5 py-4">
                    <span className="block font-semibold">{plan.name}</span>
                    <span className="mt-1 block text-lg">
                      {pickPrice(plan, currency).amount}
                      <span className="text-xs font-normal text-white/60">/month</span>
                    </span>
                    <span className="mt-0.5 block text-xs font-normal text-white/60">{pickPrice(plan, currency).note}</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-ink/10">
              {PLAN_ROWS.map((row) => (
                <tr key={String(row.key)} className="transition-colors hover:bg-primary-50">
                  <th scope="row" className="px-5 py-3 font-medium text-ink">{row.label}</th>
                  {plans.map((plan) => (
                    <td key={plan.name} className="px-5 py-3 text-ink-muted">{String(plan[row.key])}</td>
                  ))}
                </tr>
              ))}
              {(
                [
                  { label: "Automation recipes", key: "automation" as const },
                  { label: "Advanced AI models", key: "advancedAi" as const },
                ]
              ).map((row) => (
                <tr key={row.key} className="transition-colors hover:bg-primary-50">
                  <th scope="row" className="px-5 py-3 font-medium text-ink">{row.label}</th>
                  {plans.map((plan) => (
                    <td key={plan.name} className="px-5 py-3">
                      {plan[row.key] ? (
                        <span className="font-semibold text-success">Included</span>
                      ) : (
                        <span className="text-ink-muted">—</span>
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t border-ink/15">
                <th scope="row" className="px-5 py-4 text-xs font-normal text-ink-muted">
                  Reserve a plan and our team will contact you to activate it.
                </th>
                {plans.map((plan) => (
                  <td key={plan.name} className="px-5 py-4">
                    <Link
                      href={plan.href}
                      className={`inline-flex rounded-lg px-4 py-2 text-sm font-semibold ${
                        plan.highlight ? "bg-accent text-white" : "bg-primary-100 text-primary-900 hover:bg-primary-700 hover:text-white"
                      }`}
                    >
                      Choose {plan.name}
                    </Link>
                  </td>
                ))}
              </tr>
            </tfoot>
          </table>
        </div>
      )}

    </div>
  );
}

function PlanLine({ label, on }: { label: string; on: boolean }) {
  return (
    <li className={`flex items-start gap-2.5 ${on ? "text-ink" : "text-ink-muted/60"}`}>
      <span aria-hidden="true" className={`mt-0.5 shrink-0 ${on ? "text-success" : "text-ink-muted/50"}`}>
        {on ? "✓" : "—"}
      </span>
      <span className="leading-6">{label}</span>
      <span className="sr-only">{on ? "included" : "not included"}</span>
    </li>
  );
}

/* --------------------------------------------------------- social proof ---- */

export interface TestimonialRecord {
  id: string;
  authorName: string;
  authorRole: string | null;
  company: string | null;
  quote: string;
}

/**
 * Rotates through published quotes.
 *
 * Only real, administrator-published testimonials are passed in; when there are
 * none the parent renders an explicit empty state instead of this component.
 */
export function TestimonialCarousel({ testimonials }: { testimonials: TestimonialRecord[] }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const many = testimonials.length > 1;
  const motionPaused = useMotionPaused();

  useEffect(() => {
    if (!many || paused || motionPaused) return;

    const timer = window.setInterval(() => setIndex((current) => (current + 1) % testimonials.length), 6000);
    return () => window.clearInterval(timer);
  }, [many, paused, motionPaused, testimonials.length]);

  const active = testimonials[index] ?? testimonials[0];

  return (
    <div
      className="mt-8"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <figure
        key={active.id}
        className="reveal rounded-2xl border border-ink/15 bg-surface p-7 shadow-sm sm:p-10"
        data-shown="true"
      >
        <span aria-hidden="true" className="font-display text-5xl leading-none text-primary-700/25">
          &ldquo;
        </span>
        <blockquote className="mt-2 font-display text-xl leading-9 text-ink sm:text-2xl">{active.quote}</blockquote>
        <figcaption className="mt-6 flex items-center gap-3 border-t border-ink/10 pt-5 text-sm">
          <span
            aria-hidden="true"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-100 font-semibold text-primary-900"
          >
            {active.authorName.charAt(0).toUpperCase()}
          </span>
          <span>
            <span className="block font-semibold text-ink">{active.authorName}</span>
            {(active.authorRole || active.company) && (
              <span className="block text-ink-muted">
                {[active.authorRole, active.company].filter(Boolean).join(", ")}
              </span>
            )}
          </span>
        </figcaption>
      </figure>

      {many && (
        <div className="mt-5 flex items-center gap-2" role="tablist" aria-label="Choose a testimonial">
          {testimonials.map((testimonial, position) => (
            <button
              key={testimonial.id}
              type="button"
              role="tab"
              aria-selected={position === index}
              aria-label={`Show the quote from ${testimonial.authorName}`}
              onClick={() => setIndex(position)}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                position === index ? "w-8 bg-primary-700" : "w-3 bg-ink/20 hover:bg-ink/35"
              }`}
            />
          ))}
          <span className="ml-2 text-xs text-ink-muted" role="status">
            {index + 1} of {testimonials.length}
          </span>
        </div>
      )}
    </div>
  );
}

/* PrinciplesGrid, AudienceSelector, and WorkflowRail live in AboutUs.tsx. */
