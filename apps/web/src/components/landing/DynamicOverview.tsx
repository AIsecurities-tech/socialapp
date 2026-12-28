"use client";

import { useEffect, useState } from "react";
import { useMotionPaused } from "./motion";

/**
 * Product overview slides.
 *
 * This array previously held 22 slides, of which only two described behaviour
 * the product actually has. The rest advertised capabilities that do not exist
 * anywhere in the codebase: competitor intelligence, influencer and ambassador
 * tracking, A/B testing with automatic budget allocation, CRM / e-commerce /
 * support-desk integrations, long-form repurposing, semantic asset search,
 * draft version rollback, magic-link client approvals, per-location
 * franchise localisation, hashtag trend analysis, video scripting, a Brand
 * Brain that learns from edits, and cross-platform performance analytics.
 *
 * Several were not merely unbuilt but contradicted the product: "zero
 * hallucinations" is not a guarantee any LLM pipeline can make, and
 * "military-grade encryption" described OAuth tokens held in a Postgres column.
 *
 * Every slide below maps to something verified end to end. Add a slide only
 * when the behaviour it claims is demonstrable, and name the mechanism rather
 * than the aspiration.
 */
const OVERVIEW_DATA = [
  {
    title: "A content operations tool, not a prompt box.",
    p1: "SocialApp is for small teams and owner-operators who publish regularly and need the work to sound like them. You describe the business once; every later request reuses that context.",
    p2: "Each generation is a tracked job with a recorded provider, model, latency and credit cost. Output lands in review, not in your feed, so nothing reaches an audience without a person approving it.",
    features: [
      { k: "Built for", v: "Owner-operators and small marketing teams" },
      { k: "Optimised for", v: "Repeatable weekly and monthly publishing" },
      { k: "Designed around", v: "Review before anything ships" },
    ],
    image: "https://image.pollinations.ai/prompt/modern%20content%20marketing%20strategy%20flatlay%20desk%20laptop?width=800&height=500&nologo=true",
  },
  {
    title: "Every workspace is sealed off from every other.",
    p1: "Running more than one brand means one mistake can put the wrong post on the wrong feed. Workspace boundaries here are enforced on the server for every request, not by hiding things in the interface.",
    p2: "Your workspace is resolved from your session, never from anything the browser sends. A request naming another workspace's brand, post, automation or job is refused before any data is read.",
    features: [
      { k: "Built for", v: "Agencies and multi-brand owners" },
      { k: "Optimised for", v: "Strict separation between brands" },
      { k: "Designed around", v: "Server-side checks on every request" },
    ],
    image: "https://image.pollinations.ai/prompt/secure%20vault%20doors%20architecture%20minimal%20indigo?width=800&height=500&nologo=true",
  },
  {
    title: "You can see what every generation cost.",
    p1: "AI generation is not free, and it should not be a black box. Each request writes a ledger entry recording the provider, the model, the latency and the credits spent.",
    p2: "A caption costs one credit and an image costs five. A generation that fails costs nothing: the reservation is refunded and the ledger shows it, so you are never billed for output you did not get.",
    features: [
      { k: "Built for", v: "Teams with a fixed content budget" },
      { k: "Optimised for", v: "An auditable, append-only ledger" },
      { k: "Designed around", v: "No charge for failed work" },
    ],
    image: "https://image.pollinations.ai/prompt/transparent%20glass%20ledger%20accounting%20minimal%20desk?width=800&height=500&nologo=true",
  },
  {
    title: "Real providers, named in the record.",
    p1: "Captions and images are produced by configured providers with a defined fallback order. If the first provider is unavailable, the next one runs and the record says which one answered.",
    p2: "When no provider has credentials, generation fails and says so. It never quietly substitutes placeholder text, so you cannot mistake a configuration gap for a finished post.",
    features: [
      { k: "Built for", v: "Predictable output you can trace" },
      { k: "Optimised for", v: "Primary provider with fallback" },
      { k: "Designed around", v: "Failing loudly instead of faking" },
    ],
    image: "https://image.pollinations.ai/prompt/network%20routing%20nodes%20diagram%20minimal%20indigo%20dark?width=800&height=500&nologo=true",
  },
  {
    title: "Images generated against your brand, not stock.",
    p1: "Describe the shot and pick the shape you need. Visual generation runs through the same job pipeline as captions, using your brand context, and the result attaches to the post.",
    p2: "Pick the aspect ratio for the placement, square through to vertical story. Each image is a tracked job with its own cost, and the asset is stored against the post it belongs to.",
    features: [
      { k: "Built for", v: "Businesses without a design resource" },
      { k: "Optimised for", v: "Four placement aspect ratios" },
      { k: "Designed around", v: "The same review step as copy" },
    ],
    image: "https://image.pollinations.ai/prompt/product%20photography%20studio%20lighting%20ceramic%20cup?width=800&height=500&nologo=true",
  },
  {
    title: "Who can approve is decided by role.",
    p1: "Drafting and approving are separate permissions. Editors can create and edit content; approving, scheduling and publishing are refused for roles that do not hold those rights.",
    p2: "Every approval, rejection, schedule change and publish attempt is written to the workspace audit trail with the person who did it and when, and the trail is visible to you, not only to administrators.",
    features: [
      { k: "Built for", v: "Teams where more than one person posts" },
      { k: "Optimised for", v: "Draft and approve held apart" },
      { k: "Designed around", v: "An audit trail the client can read" },
    ],
    image: "https://image.pollinations.ai/prompt/team%20reviewing%20documents%20approval%20workflow%20office?width=800&height=500&nologo=true",
  },
];

export function DynamicOverview() {
  const [index, setIndex] = useState(0);
  const [fade, setFade] = useState(true);
  const motionPaused = useMotionPaused();

  useEffect(() => {
    // Pause motion (or reduced motion) holds the current slide, fully visible.
    if (motionPaused) {
      setFade(true);
      return;
    }
    let swap: ReturnType<typeof setTimeout> | undefined;
    const interval = setInterval(() => {
      setFade(false);
      swap = setTimeout(() => {
        setIndex((current) => {
          let next = current;
          while (next === current) {
            next = Math.floor(Math.random() * OVERVIEW_DATA.length);
          }
          return next;
        });
        setFade(true);
      }, 500); // 500ms fade transition
    }, 7000); // 7 seconds (giving a bit more time to read the large paragraph)

    return () => {
      clearInterval(interval);
      if (swap) clearTimeout(swap);
    };
  }, [motionPaused]);

  const currentData = OVERVIEW_DATA[index];

  return (
    <div className="flex flex-col gap-4 min-h-[500px]">
      {/* Section Header */}
      <div className="flex items-center gap-3 px-2">
        <p className="text-sm font-bold uppercase tracking-widest text-primary-700">
          Product overview
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr] items-stretch">
        {/* Left side: Blue Box */}
        <div
          className={`group relative flex flex-col justify-start overflow-hidden rounded-[2rem] border border-primary-700/50 bg-primary-900 p-8 lg:p-12 shadow-xl transition-all duration-500 ease-in-out hover:-translate-y-1 hover:shadow-2xl hover:shadow-primary-900/30 cursor-default ${
            fade ? "opacity-100" : "opacity-0"
          }`}
        >
          {/* Animated Glow Background Effects */}
          <div className="absolute -inset-1 bg-gradient-to-br from-accent/30 to-primary-500/0 opacity-0 transition-opacity duration-700 group-hover:opacity-100 blur-2xl pointer-events-none" />
          <div className="absolute -top-24 -right-24 h-64 w-64 rounded-full bg-primary-500/20 blur-[80px] transition-transform duration-1000 group-hover:scale-150 pointer-events-none" />
          
          <div className="relative z-10 flex flex-col h-full justify-center">
            <h2 className="font-display text-3xl font-bold tracking-tight text-white sm:text-4xl leading-[1.15]">
              {currentData.title}
            </h2>
            <p className="mt-6 text-lg leading-relaxed text-white/80">
              {currentData.p1}
            </p>
          </div>
        </div>

        {/* Right side: Paragraphs and Cards */}
        <div
          className={`group relative flex flex-col rounded-[2rem] border border-ink/10 bg-surface-raised/40 p-8 lg:p-12 shadow-sm transition-all duration-500 ease-in-out hover:-translate-y-1 hover:shadow-xl hover:bg-surface-raised/80 cursor-default ${
            fade ? "opacity-100" : "opacity-0"
          }`}
        >
          <div className="relative z-10 flex flex-col h-full justify-between">
            <div className="text-lg leading-relaxed text-ink-muted">
              <p>{currentData.p2}</p>
            </div>
            
            <div className="mt-10 grid gap-4 sm:grid-cols-3">
              {currentData.features.map((item) => (
                <div
                  key={item.k}
                  className="flex flex-col justify-center rounded-2xl border border-ink/10 bg-surface p-5 transition-all duration-300 group-hover:border-primary-500/20 hover:!border-primary-500 hover:shadow-md hover:-translate-y-1 cursor-default"
                >
                  <p className="text-[11px] font-bold uppercase tracking-widest text-primary-700">
                    {item.k}
                  </p>
                  <p className="mt-2 text-sm font-medium leading-relaxed text-ink/90">
                    {item.v}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
