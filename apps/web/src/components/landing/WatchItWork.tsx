"use client";
import { useRef, useState } from "react";
import Image from "next/image";
import { EXAMPLE_IMAGES } from "./example-media";

/**
 * "Watch it work": one made-up merchant, five steps, from a one-line brief to a
 * scheduled post.
 *
 * The server renders the tabbed layout with the first step open, so the
 * section height does not change on hydration (anchor jumps land correctly).
 * Without JavaScript a <noscript> style hides the tabs and shows every step in
 * order. Steps change only when the visitor picks one; nothing auto-advances.
 */

const BRIEF = "Weekend offer: 20% off family pizza meals";

const CAPTIONS = [
  {
    platform: "Instagram",
    text: "Friday is pizza night. Bring the whole family and take 20% off our family pizza meals this weekend. Book a table for four.",
  },
  {
    platform: "Facebook",
    text: "This weekend, a family pizza meal costs 20% less. Come in on Friday, share a big table and take the evening off from cooking.",
  },
  {
    platform: "X",
    text: "Weekend offer: 20% off family pizza meals. See you Friday.",
  },
];

const PHOTO = EXAMPLE_IMAGES.find((image) => image.slug === "family-deal");

const STEPS = [
  { id: "brief", label: "Brief" },
  { id: "caption", label: "Caption" },
  { id: "image", label: "Image" },
  { id: "approve", label: "Approve" },
  { id: "schedule", label: "Schedule" },
] as const;

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const pill = "inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold";

function ExampleTag() {
  return (
    <span className="rounded bg-ink/80 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-surface-raised">
      Example
    </span>
  );
}

function BriefPanel() {
  return (
    <div>
      <p className="text-sm leading-6 text-ink-muted">You type one line about what you want to promote.</p>
      <div className="mt-4 rounded-xl border border-border bg-surface px-4 py-3.5">
        <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">Your brief</p>
        <p className="mt-1.5 break-words font-display text-lg font-semibold text-primary-900 sm:text-xl">{BRIEF}</p>
      </div>
      <p className="mt-4 text-sm leading-6 text-ink-muted">
        Your business details are already saved in Brand Brain, so you don&apos;t explain them again.
      </p>
    </div>
  );
}

function CaptionPanel() {
  return (
    <div>
      <p className="text-sm leading-6 text-ink-muted">
        You get a few drafts to choose from. These are sample drafts written for this example.
      </p>
      <ul className="mt-4 grid gap-3">
        {CAPTIONS.map((caption, index) => (
          <li
            key={caption.platform}
            className={`rounded-xl border p-4 ${index === 0 ? "border-primary-500 bg-primary-50" : "border-border bg-surface"}`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className={`${pill} bg-primary-100 text-primary-900`}>{caption.platform}</span>
              <span className="text-xs text-ink-muted">{caption.text.length} characters</span>
            </div>
            <p className="mt-2.5 text-sm leading-6 text-ink">{caption.text}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}

function ImagePanel() {
  return (
    <div className="grid gap-5 sm:grid-cols-[minmax(0,14rem)_1fr] sm:items-center">
      {PHOTO && (
        <figure className="relative mx-auto aspect-[4/5] w-full max-w-[14rem] overflow-hidden rounded-xl border border-border bg-surface-sunken sm:mx-0">
          <Image src={PHOTO.src} alt={PHOTO.alt} fill sizes="224px" className="object-cover" />
          <span className="absolute left-2 top-2">
            <ExampleTag />
          </span>
          <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent p-3 font-display text-sm font-semibold text-white">
            Family deal: 20% off
          </figcaption>
        </figure>
      )}
      <div>
        <p className="text-sm leading-6 text-ink-muted">
          Add a photo to go with the caption. You can use your own, or describe the picture you want and review the result.
        </p>
        {PHOTO && (
          <p className="mt-3 text-xs leading-5 text-ink-muted">
            Example photo by{" "}
            <a href={PHOTO.sourceUrl} className="underline hover:text-ink" target="_blank" rel="noopener noreferrer">
              {PHOTO.photographer}
            </a>{" "}
            on Pexels.
          </p>
        )}
      </div>
    </div>
  );
}

function ApprovePanel() {
  return (
    <div>
      <p className="text-sm leading-6 text-ink-muted">Nothing goes out until you say so. The post moves one step at a time.</p>
      <ol className="mt-4 flex flex-wrap items-center gap-2" aria-label="Post status">
        <li className={`${pill} bg-ink/10 text-ink-muted`}>Draft</li>
        <li aria-hidden="true" className="text-ink-muted">→</li>
        <li className={`${pill} bg-warning/15 text-ink`}>Review</li>
        <li aria-hidden="true" className="text-ink-muted">→</li>
        <li className={`${pill} bg-success/15 text-success`}>Approved</li>
      </ol>
      <p className="mt-4 rounded-xl border border-success/30 bg-success/10 px-4 py-3 text-sm font-semibold text-ink">
        Approved by you
      </p>
      <p className="mt-3 text-xs leading-5 text-ink-muted">The approval is saved in your audit trail with your name on it.</p>
    </div>
  );
}

function SchedulePanel() {
  return (
    <div>
      <p className="text-sm leading-6 text-ink-muted">Pick a slot. The post sits on your calendar, ready for the day.</p>
      <ol className="mt-4 grid grid-cols-7 gap-1.5 sm:gap-2" aria-label="Week view">
        {DAYS.map((day) => {
          const fri = day === "Fri";
          return (
            <li
              key={day}
              className={`flex min-h-[5.5rem] flex-col items-center rounded-lg border px-0.5 py-2 text-center ${
                fri ? "border-accent bg-accent/10" : "border-border bg-surface"
              }`}
            >
              <span className={`text-[11px] font-semibold sm:text-xs ${fri ? "text-ink" : "text-ink-muted"}`}>{day}</span>
              {fri && (
                <span className="mt-2 w-full rounded bg-primary-700 px-0.5 py-1 text-[10px] font-semibold leading-tight text-white sm:text-[11px]">
                  Pizza offer
                </span>
              )}
            </li>
          );
        })}
      </ol>
      <p className="mt-4 text-sm font-semibold text-ink">Friday, 7:00 pm IST</p>
      <p className="mt-1 text-xs leading-5 text-ink-muted">
        Publishing to a platform needs a connected account for that platform.
      </p>
    </div>
  );
}

const PANELS = [BriefPanel, CaptionPanel, ImagePanel, ApprovePanel, SchedulePanel];

export function WatchItWork() {
  const [active, setActive] = useState(0);
  const [touched, setTouched] = useState(false);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);

  function go(next: number) {
    setTouched(true);
    setActive(next);
    tabs.current[next]?.focus();
  }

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
    if (event.key in map) {
      event.preventDefault();
      go(map[event.key]);
    }
  }

  return (
    <div className="watch-it-work">
      <style>{`
        @keyframes ww-in { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; } }
        .ww-in { animation: ww-in 280ms cubic-bezier(.22,1,.36,1) both; }
        @media (prefers-reduced-motion: reduce) { .ww-in { animation: none; } }
        html[data-motion="paused"] .ww-in { animation: none; }
        .watch-it-work .ww-off { display: none; }
      `}</style>
      {/* Without JavaScript the tabs cannot switch, so show every step in order. */}
      <noscript
        dangerouslySetInnerHTML={{
          __html:
            "<style>.watch-it-work .ww-tabs{display:none!important}.watch-it-work .ww-off{display:block!important}.watch-it-work .ww-panels{display:grid;gap:1.25rem}</style>",
        }}
      />

      <div className="max-w-2xl">
        <p className="text-sm font-semibold text-primary-700">Watch it work</p>
        <h2 className="mt-3 font-display text-3xl font-semibold tracking-tight text-primary-900 sm:text-4xl">
          From one line to a scheduled post
        </h2>
        <p className="mt-4 text-lg leading-7 text-ink-muted">
          Follow a made-up pizza restaurant through five steps. Pick any step to look closer.
        </p>
      </div>

      <div className="mt-8 rounded-2xl border border-border bg-surface-raised p-4 shadow-xs sm:p-7">
        <div className="flex flex-wrap items-center gap-3">
          <ExampleTag />
          <p className="font-display text-lg font-semibold text-primary-900">Friday family pizza offer</p>
        </div>

        <div
          role="tablist"
          aria-label="Steps in the example"
          className="ww-tabs mt-5 grid grid-cols-5 gap-1 sm:gap-2"
        >
          {STEPS.map((step, index) => {
            const selected = index === active;
            return (
              <button
                key={step.id}
                ref={(el) => {
                  tabs.current[index] = el;
                }}
                type="button"
                role="tab"
                id={`ww-tab-${step.id}`}
                aria-selected={selected}
                aria-controls={`ww-panel-${step.id}`}
                tabIndex={selected ? 0 : -1}
                onClick={() => go(index)}
                onKeyDown={(event) => onKeyDown(event, index)}
                className={`flex min-w-0 flex-col items-center gap-1.5 rounded-xl border px-1 py-2.5 text-[11px] font-semibold transition-colors duration-200 sm:flex-row sm:justify-center sm:gap-2 sm:px-3 sm:text-sm ${
                  selected
                    ? "border-primary-700 bg-primary-700 text-white"
                    : "border-border bg-surface text-ink-muted hover:border-primary-500 hover:text-ink"
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] ${
                    selected ? "bg-white/25" : "bg-ink/10"
                  }`}
                >
                  {index + 1}
                </span>
                <span className="truncate">{step.label}</span>
              </button>
            );
          })}
        </div>

        <div className="ww-panels mt-5">
          {STEPS.map((step, index) => {
            const Panel = PANELS[index];
            const shown = index === active;
            return (
              <section
                key={step.id}
                role="tabpanel"
                id={`ww-panel-${step.id}`}
                aria-labelledby={`ww-tab-${step.id}`}
                className={`min-w-0 rounded-xl border border-border bg-surface-raised p-4 sm:p-5 ${
                  shown ? (touched ? "ww-in" : "") : "ww-off"
                }`}
              >
                <h3 className="mb-3 font-display text-base font-semibold text-primary-900">
                  {index + 1}. {step.label}
                </h3>
                <Panel />
              </section>
            );
          })}
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-4">
        <a
          href="#pricing"
          className="rounded-lg bg-primary-700 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-primary-900"
        >
          See plans
        </a>
        <p className="text-sm text-ink-muted">The business, offer and posts above are examples.</p>
      </div>
    </div>
  );
}
