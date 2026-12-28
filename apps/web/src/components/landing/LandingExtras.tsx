"use client";

import { useEffect, useRef, useState } from "react";
import { isMotionPaused } from "./motion";

/**
 * Counts up to a value the first time it scrolls into view.
 *
 * The figures passed in are counts of things that exist in the product
 * (modules, presets, platforms, workflow states) — not usage or customer
 * numbers, which this deployment has no basis to claim.
 */
function useCountUp(target: number, durationMs = 1100) {
  const ref = useRef<HTMLParagraphElement | null>(null);
  const [value, setValue] = useState(0);
  const started = useRef(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;

    const run = () => {
      if (started.current) return;
      started.current = true;

      // Pause motion and reduced motion show the final figure straight away.
      if (isMotionPaused()) {
        setValue(target);
        return;
      }

      const start = performance.now();
      const tick = (now: number) => {
        const progress = Math.min(1, (now - start) / durationMs);
        // Ease out so the last digits settle rather than snapping.
        setValue(Math.round(target * (1 - Math.pow(1 - progress, 3))));
        if (progress < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    };

    if (typeof IntersectionObserver === "undefined") {
      run();
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            run();
            observer.disconnect();
          }
        }
      },
      { threshold: 0 }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [target, durationMs]);

  return { ref, value };
}

const STATS = [
  // Video is deliberately not counted: /dashboard/create/video does not exist
  // and no video provider is routed, so the tile is disabled in the product.
  { target: 3, suffix: "", label: "Creation modules", detail: "Copy, Visual, Structured" },
  { target: 40, suffix: "+", label: "Generation presets", detail: "Grouped inside the four modules" },
  { target: 7, suffix: "", label: "Platforms supported", detail: "For generation and formatting" },
  // PostStatus has nine members; the AboutStats block on the same page says 9,
  // and the two must not disagree.
  { target: 9, suffix: "", label: "Workflow states", detail: "Server-enforced, end to end" },
];

export function AnimatedStats() {
  return (
    <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {STATS.map((stat, index) => (
        <StatTile key={stat.label} {...stat} delay={index * 90} />
      ))}
    </dl>
  );
}

function StatTile({
  target,
  suffix,
  label,
  detail,
  delay,
}: {
  target: number;
  suffix: string;
  label: string;
  detail: string;
  delay: number;
}) {
  const { ref, value } = useCountUp(target);
  return (
    <div
      className="lift rounded-xl border border-ink/15 bg-surface-raised p-5"
      style={{ transitionDelay: `${delay}ms` }}
    >
      <p ref={ref} className="font-display text-4xl font-semibold tracking-tight text-primary-900 tabular-nums">
        {value}
        {suffix}
      </p>
      <dt className="mt-2 text-sm font-semibold text-ink">{label}</dt>
      <dd className="mt-1 text-xs leading-5 text-ink-muted">{detail}</dd>
    </div>
  );
}

const MARQUEE_ITEMS = [
  "Professional captions", "Promotional copy", "Educational posts", "Product spotlights",
  "Service explainers", "Announcements", "Festival creatives", "Seasonal campaigns",
  "Local event posts", "Poll ideas", "Story ideas", "Hashtag sets", "Calls to action",
  "AI image generation", "Promotional posters", "Branded graphics", "Ad creatives",
  "Image variations", "Reel concepts", "Reel scripts", "Scroll-stopping hooks",
  "Scene breakdowns", "Voiceover scripts", "Subtitles", "Carousels", "Multi-slide copy",
  "Ad copy packages", "Campaign sequences", "Content repurposing",
];

/**
 * A continuous band of capability names.
 *
 * Duplicated once so the CSS translate loop is seamless; the copy is hidden
 * from assistive technology to avoid reading every label twice.
 */
export function CapabilityMarquee() {
  return (
    <div className="marquee-host relative overflow-hidden border-y border-ink/10 bg-primary-900 py-4">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 z-10 w-16 bg-gradient-to-r from-primary-900 to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 right-0 z-10 w-16 bg-gradient-to-l from-primary-900 to-transparent"
      />
      <div className="marquee-track">
        {[0, 1].map((copy) => (
          <ul
            key={copy}
            aria-hidden={copy === 1 ? "true" : undefined}
            aria-label={copy === 0 ? "Generation capabilities" : undefined}
            className="flex shrink-0 items-center gap-3 pr-3"
          >
            {MARQUEE_ITEMS.map((item) => (
              <li
                key={item}
                className="whitespace-nowrap rounded-full border border-white/15 bg-white/5 px-4 py-1.5 text-sm text-white/75"
              >
                {item}
              </li>
            ))}
          </ul>
        ))}
      </div>
    </div>
  );
}

/**
 * The hero panel: a generation request advancing through its real lifecycle.
 *
 * The step highlight cycles on a timer so the sequence reads as a process. It is
 * an illustration of the pipeline, labelled as such, not live telemetry.
 */
const LIFECYCLE = [
  { n: "01", title: "Intent + brand context", state: "Validated" },
  { n: "02", title: "Provider route selected", state: "Configured only" },
  { n: "03", title: "Output + usage persisted", state: "Atomic record" },
  { n: "04", title: "Human review", state: "Before schedule" },
];

export function HeroLifecycle() {
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (isMotionPaused()) return;

    const timer = window.setInterval(() => setStep((current) => (current + 1) % LIFECYCLE.length), 2200);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <div
      className="rounded-xl border border-white/15 bg-white/[0.06] p-5 shadow-2xl sm:p-6"
      aria-label="Illustration of the generation request lifecycle"
    >
      <div className="flex items-center justify-between border-b border-white/10 pb-4">
        <div>
          <p className="text-sm font-semibold text-white">Request lifecycle</p>
          <p className="mt-1 text-xs text-white/50">One auditable content job</p>
        </div>
        <span className="rounded-full border border-amber-300/30 bg-amber-300/10 px-2.5 py-1 text-xs font-medium text-amber-200">
          Approval required
        </span>
      </div>

      <ol className="mt-5 space-y-3">
        {LIFECYCLE.map((item, index) => {
          const current = index === step;
          return (
            <li
              key={item.n}
              className={`relative grid grid-cols-[2.25rem_1fr_auto] items-center gap-3 rounded-lg border p-3 transition-colors duration-500 ${
                current ? "border-amber-300/40 bg-amber-300/10" : "border-white/10 bg-black/10"
              }`}
            >
              <span className={`font-display text-xs font-semibold ${current ? "text-amber-200" : "text-amber-300/60"}`}>
                {item.n}
              </span>
              <span className="text-sm font-medium text-white">{item.title}</span>
              <span className="text-xs text-white/45">{item.state}</span>
              {current && (
                <span
                  aria-hidden="true"
                  className="absolute -left-px top-1/2 h-6 w-0.5 -translate-y-1/2 rounded-full bg-amber-300"
                />
              )}
            </li>
          );
        })}
      </ol>

      <div className="mt-5 grid grid-cols-3 divide-x divide-white/10 border-t border-white/10 pt-4 text-center">
        <div>
          <p className="text-xs text-white/45">Tenant</p>
          <p className="mt-1 text-sm font-medium text-white">Server-owned</p>
        </div>
        <div>
          <p className="text-xs text-white/45">Output</p>
          <p className="mt-1 text-sm font-medium text-white">Persisted</p>
        </div>
        <div>
          <p className="text-xs text-white/45">Failure</p>
          <p className="mt-1 text-sm font-medium text-white">Visible</p>
        </div>
      </div>
    </div>
  );
}
