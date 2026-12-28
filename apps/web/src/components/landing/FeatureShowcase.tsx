"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  AnalyticsFrame,
  ApprovalFrame,
  AutomationFrame,
  BrandFrame,
} from "./FeatureFrames";

interface Feature {
  id: string;
  name: string;
  tagline: string;
  description: string;
  bullets: string[];
  /** What the deployment must have for this to run. Stated, not implied. */
  requires: string | null;
  href: string;
  frame?: () => JSX.Element;
  example?: { caption: string; alt: string; width: number; height: number };
}

const FEATURES: Feature[] = [
  {
    id: "caption",
    name: "Captions & copy",
    tagline: "Write a caption",
    description: "Tell SocialApp what you want your post to do. Review the draft before you use it.",
    bullets: ["Choose a goal, such as sending readers to your website.", "Pick the platform and type of post.", "Set the tone to match your business."],
    requires: "Text generation enabled for your workspace",
    href: "/dashboard/content/create",
    example: { caption: "Setting a caption brief", alt: "The caption form pairs a website traffic goal with Instagram and a promotional post.", width: 850, height: 317 },
  },
  {
    id: "image",
    name: "Images",
    tagline: "Create a post image",
    description: "Describe what should appear in your image and how it should look. Review the result before you use it in a post.",
    bullets: ["Choose a style, such as a product photo or lifestyle scene.", "Pick a square, portrait, vertical or landscape format.", "Describe the subject, setting and lighting."],
    requires: "Image generation enabled for your workspace",
    href: "/dashboard/content/creative",
    example: { caption: "Choosing an image style and size", alt: "The image form shows Product showcase and a square aspect ratio selected.", width: 1018, height: 441 },
  },
  {
    id: "calendar",
    name: "Calendar",
    tagline: "See scheduled posts",
    description: "See which dates have a post scheduled. Use the gaps to decide what to prepare next.",
    bullets: ["See your posting dates together in Month view.", "Focus on a shorter stretch in Week view.", "Read posts in List view, including unscheduled work."],
    requires: null,
    href: "/dashboard/calendar",
    example: { caption: "An empty week in Month view", alt: "The November calendar shows the first week with no scheduled posts.", width: 1113, height: 320 },
  },
  {
    id: "approval",
    name: "Review & approval",
    tagline: "Nothing goes out until you say so",
    description:
      "Every draft waits for your decision. You approve it or reject it. Only approved posts can be scheduled.",
    bullets: [
      "Read each draft, then approve or reject it.",
      "Select several drafts in your content list and approve or reject them in one go.",
      "Every approval is saved in your audit trail with the name of the person who made it.",
    ],
    requires: "Publishing to a platform needs a connected account for that platform",
    href: "/dashboard/content",
    frame: ApprovalFrame,
  },
  {
    id: "brand",
    name: "Brand Brain",
    tagline: "Tell it about your business once",
    description:
      "Save the basics about your business in one place. New captions and images start from those details, so you don't repeat them every time.",
    bullets: [
      "Add your industry, location, audience and tone of voice.",
      "List your products, services and current offers.",
      "Note words to use and words to avoid.",
    ],
    requires: "Text generation enabled for your workspace. Review every draft, because it can still need edits.",
    href: "/dashboard/brand",
    frame: BrandFrame,
  },
  {
    id: "automation",
    name: "Automation",
    tagline: "Drafts on a schedule, ready for you to review",
    description:
      "Pick a ready-made recipe, such as a weekly mix of posts, and SocialApp creates drafts on that schedule. They wait for your review. Nothing is published for you.",
    bullets: [
      "Start from a weekly, daily or monthly recipe.",
      "Pause a recipe and start it again later.",
      "See the history of each run, including the reason if one failed.",
    ],
    requires: "A plan that includes automation, and text generation enabled for your workspace",
    href: "/dashboard/automation",
    frame: AutomationFrame,
  },
  {
    id: "analytics",
    name: "Analytics",
    tagline: "See what you made, and results once you connect",
    description:
      "See how much you have created, approved and scheduled. Reach and engagement figures only appear after you connect a social account. Until then, those figures stay blank.",
    bullets: [
      "Track posts created, approved and scheduled over time.",
      "See how many credits each kind of task has used.",
      "Compare how your posts are split across platforms.",
    ],
    requires: "Reach and engagement need a connected social account",
    href: "/dashboard/analytics",
    frame: AnalyticsFrame,
  },
];
export function FeatureShowcase() {
  const [activeId, setActiveId] = useState(FEATURES[0].id);
  const active = FEATURES.find((feature) => feature.id === activeId) ?? FEATURES[0];
  const ActiveFrame = active.frame;

  return (
    <div className="mt-10 grid gap-6 lg:grid-cols-[minmax(0,22rem)_1fr] lg:gap-8">
      {/* Selector. Buttons rather than links: choosing a feature stays on the page. */}
      <div role="tablist" aria-label="Product features" aria-orientation="vertical" className="flex flex-col gap-2">
        {FEATURES.map((feature, index) => {
          const selected = feature.id === active.id;
          return (
            <button
              key={feature.id}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls="feature-detail-panel"
              tabIndex={selected ? 0 : -1}
              id={`feature-tab-${feature.id}`}
              onClick={() => setActiveId(feature.id)}
              onKeyDown={(event) => {
                let next: number;
                switch (event.key) {
                  case "ArrowDown": case "ArrowRight": next = (index + 1) % FEATURES.length; break;
                  case "ArrowUp": case "ArrowLeft": next = (index + FEATURES.length - 1) % FEATURES.length; break;
                  case "Home": next = 0; break;
                  case "End": next = FEATURES.length - 1; break;
                  default: return;
                }
                event.preventDefault();
                setActiveId(FEATURES[next].id);
                document.getElementById(`feature-tab-${FEATURES[next].id}`)?.focus();
              }}
              className={`lift rounded-xl border p-4 text-left ${
                selected
                  ? "border-primary-700 bg-primary-50 shadow-sm"
                  : "border-ink/15 bg-surface-raised hover:border-primary-500"
              }`}
            >
              <span className="flex items-center justify-between gap-3">
                <span className={`text-sm font-semibold ${selected ? "text-primary-900" : "text-ink"}`}>
                  {feature.name}
                </span>
                <span
                  aria-hidden="true"
                  className={`shrink-0 text-base transition-transform duration-200 ${
                    selected ? "translate-x-0 text-primary-700" : "-translate-x-1 text-ink-muted/40"
                  }`}
                >
                  →
                </span>
              </span>
              <span className="mt-1 block text-xs leading-5 text-ink-muted">{feature.tagline}</span>
            </button>
          );
        })}
      </div>

      {/* Detail panel. Keyed so the frame animates in when the feature changes. */}
      <div
        key={active.id}
        role="tabpanel"
        id="feature-detail-panel"
        aria-labelledby={`feature-tab-${active.id}`}
        className={`reveal grid min-w-0 content-start gap-6 rounded-xl border border-ink/15 bg-surface-raised p-5 sm:p-7 ${active.example ? "" : "lg:grid-cols-[1fr_minmax(0,20rem)]"}`}
        data-shown="true"
      >
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-primary-700">{active.tagline}</p>
          <h3 className="mt-2 font-display text-2xl font-semibold tracking-tight text-primary-900">{active.name}</h3>
          <p className="mt-3 text-sm leading-7 text-ink-muted">{active.description}</p>

          <ul className="mt-5 space-y-2.5">
            {active.bullets.map((bullet) => (
              <li key={bullet} className="flex gap-2.5 text-sm leading-6 text-ink">
                <span aria-hidden="true" className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-primary-700" />
                {bullet}
              </li>
            ))}
          </ul>

          <div className="mt-6 flex flex-wrap items-center gap-4">
            <Link
              href={active.href}
              className="rounded-lg bg-primary-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-900"
            >
              Open in the app
            </Link>
            {active.requires && (
              <p className="max-w-xs text-xs leading-5 text-ink-muted">
                <span className="font-semibold text-ink">Needs:</span> {active.requires}
              </p>
            )}
          </div>
        </div>

        {active.example ? (
          <figure className="overflow-hidden rounded-lg border border-ink/15">
            <figcaption className="border-b border-ink/15 bg-primary-50 px-4 py-2 text-sm text-primary-900">
              <strong>Example:</strong> {active.example.caption}
            </figcaption>
            <Image src={`/media/examples/showcase-${active.id}.webp`} unoptimized
              alt={active.example.alt} width={active.example.width} height={active.example.height}
              className="block h-auto w-full" />
          </figure>
        ) : ActiveFrame && <div className="lg:pt-1"><ActiveFrame /></div>}
      </div>
    </div>
  );
}
