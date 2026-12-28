"use client";
import { useState } from "react";
import {
  ApprovalFrame,
  BrandFrame,
  CalendarFrame,
  CaptionFrame,
  ImageFrame,
} from "./FeatureFrames";
interface Step {
  id: number;
  label: string;
  headline: string;
  copy: string;
  detail: string[];
  frame: () => JSX.Element;
}
const STEPS: Step[] = [
  {
    id: 1,
    label: "Tell it about your business",
    headline: "Do this once, not every time",
    copy: "Save what makes your business yours: what you do, who you serve and how you like to sound. Every new draft starts from these details.",
    detail: ["Your industry, location and audience", "Your tone of voice", "Your products, services and offers", "Words to use and words to avoid"],
    frame: BrandFrame,
  },
  {
    id: 2,
    label: "Choose what to make",
    headline: "Start from a preset, not a blank box",
    copy: "Pick captions, images, video ideas or multi-part posts such as carousels. Each one opens with options to fill in, so you start close to what you need.",
    detail: ["Captions for promotions, tips and announcements", "Images in the shape each platform needs", "Reel ideas, scripts and hooks", "Carousels and ad copy"],
    frame: CaptionFrame,
  },
  {
    id: 3,
    label: "Generate a draft",
    headline: "See what it costs before you start",
    copy: "SocialApp checks that you have enough credits, then writes your draft. If something isn't set up, you get an error that says what is missing. You never get made-up output.",
    detail: ["Your workspace and plan are checked for you", "Credits are checked before each generation", "Each generation is recorded in your credits ledger", "A missing setup step shows a clear error"],
    frame: ImageFrame,
  },
  {
    id: 4,
    label: "Review and approve",
    headline: "You decide what goes out",
    copy: "Read the draft, edit it, and approve or reject it. Nothing moves forward until you do, and each decision is saved with your name.",
    detail: ["Compare the drafts you get", "Edit the text before approving", "Reject a draft you don't want", "See who approved each post"],
    frame: ApprovalFrame,
  },
  {
    id: 5,
    label: "Schedule it",
    headline: "See your month at a glance",
    copy: "Give each approved post a date and time. Month, week and list views show the same posts, so you can spot a quiet week early.",
    detail: ["Month, week and list views", "Colours show where each post is in the process", "Only approved posts can be scheduled", "Posting to a platform needs a connected account"],
    frame: CalendarFrame,
  },
];
/**
 * How it works as a stepper. Steps change only when the visitor picks one.
 * Arrow keys, Home and End move between steps.
 */
export function HowItWorks() {
  const [activeId, setActiveId] = useState(1);
  const active = STEPS.find((step) => step.id === activeId) ?? STEPS[0];
  const ActiveFrame = active.frame;
  const progress = (active.id / STEPS.length) * 100;
  function onKeyDown(event: React.KeyboardEvent, index: number) {
    const last = STEPS.length - 1;
    const map: Record<string, number> = {
      ArrowRight: index === last ? 0 : index + 1,
      ArrowDown: index === last ? 0 : index + 1,
      ArrowLeft: index === 0 ? last : index - 1,
      ArrowUp: index === 0 ? last : index - 1,
      Home: 0,
      End: last,
    };
    if (!(event.key in map)) return;
    event.preventDefault();
    const next = STEPS[map[event.key]].id;
    setActiveId(next);
    document.getElementById(`how-tab-${next}`)?.focus();
  }
  return (
    <div className="mt-10">
      <div className="relative">
        <span aria-hidden="true" className="absolute left-0 right-0 top-5 h-0.5 rounded-full bg-ink/10" />
        <span
          aria-hidden="true"
          className="absolute left-0 top-5 h-0.5 rounded-full bg-primary-700 transition-[width] duration-500 ease-out"
          style={{ width: `${progress}%` }}
        />
        <div role="tablist" aria-label="How it works" className="relative grid grid-cols-2 gap-y-6 sm:grid-cols-3 lg:grid-cols-5">
          {STEPS.map((step, index) => {
            const done = step.id < active.id;
            const current = step.id === active.id;
            return (
              <div key={step.id} className="flex flex-col items-center px-1 text-center">
                <button
                  type="button"
                  role="tab"
                  id={`how-tab-${step.id}`}
                  aria-selected={current}
                  aria-controls="how-it-works-panel"
                  tabIndex={current ? 0 : -1}
                  onClick={() => setActiveId(step.id)}
                  onKeyDown={(event) => onKeyDown(event, index)}
                  className="group flex flex-col items-center rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                >
                  <span
                    className={`flex h-10 w-10 items-center justify-center rounded-full border-2 font-display text-sm font-bold transition-all duration-300 ${
                      current
                        ? "scale-110 border-primary-700 bg-primary-700 text-white shadow-lg"
                        : done
                          ? "border-primary-700 bg-primary-100 text-primary-900"
                          : "border-ink/15 bg-surface-raised text-ink-muted group-hover:border-primary-500"
                    }`}
                  >
                    <span aria-hidden="true">{done ? "✓" : step.id}</span>
                  </span>
                  <span
                    className={`mt-3 max-w-[9rem] text-sm font-semibold leading-5 transition-colors ${
                      current ? "text-primary-900" : "text-ink-muted group-hover:text-ink"
                    }`}
                  >
                    {step.label}
                  </span>
                </button>
              </div>
            );
          })}
        </div>
      </div>
      <div
        key={active.id}
        id="how-it-works-panel"
        role="tabpanel"
        aria-labelledby={`how-tab-${active.id}`}
        className="reveal mt-10 grid gap-8 rounded-2xl border border-ink/15 bg-surface-raised p-5 sm:p-9 lg:grid-cols-[1fr_minmax(0,24rem)] lg:items-center"
        data-shown="true"
      >
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-primary-700">
            Step {active.id} of {STEPS.length}
          </p>
          <h3 className="mt-2.5 font-display text-2xl font-semibold tracking-tight text-primary-900 sm:text-3xl">
            {active.headline}
          </h3>
          <p className="mt-4 max-w-2xl text-base leading-7 text-ink-muted">{active.copy}</p>
          <ul className="mt-6 grid gap-2.5 sm:grid-cols-2">
            {active.detail.map((item) => (
              <li key={item} className="flex gap-2.5 text-sm leading-6 text-ink">
                <span aria-hidden="true" className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
                {item}
              </li>
            ))}
          </ul>
        </div>
        <div className="min-w-0 lg:w-full lg:justify-self-end">
          <ActiveFrame />
        </div>
      </div>
    </div>
  );
}
