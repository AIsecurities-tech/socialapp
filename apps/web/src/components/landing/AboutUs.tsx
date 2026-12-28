"use client";
import { useState } from "react";
import Link from "next/link";
/* ------------------------------------------------------------ who it's for -- */
interface Audience {
  id: string;
  label: string;
  mark: string;
  headline: string;
  problem: string;
  answer: string;
  wins: string[];
  plan: string;
}
const AUDIENCES: Audience[] = [
  {
    id: "owner",
    label: "Owner-operators",
    mark: "◈",
    headline: "You run the business and the posting",
    problem:
      "Posting happens between serving customers and closing up. It slips first, and then your page goes quiet for weeks.",
    answer:
      "Tell SocialApp about your business once. Then describe an offer in one line, review the drafts and schedule the ones you like.",
    wins: ["Write a month of posts in one sitting", "Start from presets, not a blank box", "Approve drafts from your phone"],
    plan: "Starter",
  },
  {
    id: "team",
    label: "Small teams",
    mark: "◍",
    headline: "Several people, one voice",
    problem:
      "When more than one person writes for a brand, the tone drifts and nobody is sure which version was approved.",
    answer:
      "Brand Brain keeps your voice in one place. Team roles separate who writes from who approves, and every approval shows who made it.",
    wins: ["One shared brand voice", "Owner, admin, editor and viewer roles", "See who approved each post"],
    plan: "Pro",
  },
  {
    id: "agency",
    label: "Agencies",
    mark: "▦",
    headline: "Clients ask what was posted, and why",
    problem:
      "Answering that from a scheduling tool and a chat thread is guesswork.",
    answer:
      "Each approval is saved with the person who made it, and each generation is recorded with its credit use. You can show clients the trail.",
    wins: ["Keep each client's brand separate", "See credit use per workspace", "Share an audit trail"],
    plan: "Premium",
  },
];
export function AudienceSelector() {
  const [activeId, setActiveId] = useState(AUDIENCES[0].id);
  const active = AUDIENCES.find((audience) => audience.id === activeId) ?? AUDIENCES[0];
  function onKeyDown(event: React.KeyboardEvent, index: number) {
    const last = AUDIENCES.length - 1;
    const map: Record<string, number> = {
      ArrowRight: index === last ? 0 : index + 1,
      ArrowLeft: index === 0 ? last : index - 1,
      Home: 0,
      End: last,
    };
    if (!(event.key in map)) return;
    event.preventDefault();
    const next = AUDIENCES[map[event.key]];
    setActiveId(next.id);
    document.getElementById(`audience-tab-${next.id}`)?.focus();
  }
  return (
    <div className="mt-8">
      <div role="tablist" aria-label="Who SocialApp is for" className="flex flex-wrap gap-2">
        {AUDIENCES.map((audience, index) => {
          const selected = audience.id === active.id;
          return (
            <button
              key={audience.id}
              id={`audience-tab-${audience.id}`}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls={`audience-${audience.id}`}
              tabIndex={selected ? 0 : -1}
              onClick={() => setActiveId(audience.id)}
              onKeyDown={(event) => onKeyDown(event, index)}
              className={`flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition-colors ${
                selected
                  ? "border-primary-700 bg-primary-700 text-white"
                  : "border-ink/15 bg-surface-raised text-ink-muted hover:border-primary-500 hover:text-ink"
              }`}
            >
              <span aria-hidden="true">{audience.mark}</span>
              {audience.label}
            </button>
          );
        })}
      </div>
      <div
        key={active.id}
        id={`audience-${active.id}`}
        role="tabpanel"
        aria-labelledby={`audience-tab-${active.id}`}
        className="reveal mt-6 grid gap-6 rounded-2xl border border-ink/15 bg-surface-raised p-5 sm:p-8 lg:grid-cols-[1.15fr_0.85fr]"
        data-shown="true"
      >
        <div className="min-w-0">
          <h3 className="font-display text-xl font-semibold text-primary-900 sm:text-2xl">{active.headline}</h3>
          <div className="mt-5 space-y-5">
            <div className="rounded-xl border-l-2 border-error/40 bg-error/[0.04] py-3 pl-4 pr-3">
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-error/80">The problem</p>
              <p className="mt-1.5 text-sm leading-6 text-ink">{active.problem}</p>
            </div>
            <div className="rounded-xl border-l-2 border-success/50 bg-success/[0.05] py-3 pl-4 pr-3">
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-success">How SocialApp helps</p>
              <p className="mt-1.5 text-sm leading-6 text-ink">{active.answer}</p>
            </div>
          </div>
        </div>
        <div className="min-w-0 lg:border-l lg:border-ink/10 lg:pl-6">
          <ul className="space-y-2.5">
            {active.wins.map((win) => (
              <li key={win} className="flex items-start gap-2.5 rounded-lg bg-surface px-3.5 py-3 text-sm leading-6 text-ink">
                <span aria-hidden="true" className="mt-0.5 shrink-0 text-accent">✓</span>
                {win}
              </li>
            ))}
          </ul>
          <div className="mt-5 rounded-xl border border-primary-500/40 bg-primary-50 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-primary-700">Recommended plan</p>
            <p className="mt-1 font-display text-lg font-semibold text-primary-900">{active.plan}</p>
            <Link
              href={`/signup?plan=${active.plan.toLowerCase()}`}
              className="lift mt-3 inline-block rounded-lg bg-primary-700 px-4 py-2 text-sm font-semibold text-white hover:bg-primary-900"
            >
              Choose {active.plan}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
/* ------------------------------------------------------------- principles -- */
const PRINCIPLES = [
  {
    mark: "01",
    title: "You approve every post",
    copy: "SocialApp writes drafts. A post is only scheduled after a person approves it.",
  },
  {
    mark: "02",
    title: "A record of every decision",
    copy: "Approvals and changes go into an audit trail that shows who did what and when.",
  },
  {
    mark: "03",
    title: "The right access for each person",
    copy: "Give each teammate a role: owner, admin, editor or viewer. Viewers can look but not change anything.",
  },
  {
    mark: "04",
    title: "Credits you can check",
    copy: "Every generation uses credits and is recorded in a ledger, so you can see where your balance went.",
  },
  {
    mark: "05",
    title: "Your provider keys stay on the server",
    copy: "Provider keys are never sent to your browser, so they can't be seen from a web page.",
  },
  {
    mark: "06",
    title: "Errors, not fake results",
    copy: "If a setup step is missing, you see an error. SocialApp never makes up a caption, image or published post.",
  },
];
/** Six commitments, each expanding on hover, focus or click. */
export function PrinciplesGrid() {
  const [openIndex, setOpenIndex] = useState(0);
  return (
    <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {PRINCIPLES.map((principle, index) => {
        const open = index === openIndex;
        return (
          <button
            key={principle.mark}
            type="button"
            aria-expanded={open}
            onMouseEnter={() => setOpenIndex(index)}
            onFocus={() => setOpenIndex(index)}
            onClick={() => setOpenIndex(index)}
            className={`lift rounded-xl border p-5 text-left transition-colors ${
              open ? "border-primary-700 bg-primary-50" : "border-ink/15 bg-surface-raised"
            }`}
          >
            <span className={`font-display text-xs font-bold ${open ? "text-primary-700" : "text-ink-muted"}`}>
              {principle.mark}
            </span>
            <h4 className="mt-2 font-semibold text-ink">{principle.title}</h4>
            <span
              className={`grid text-sm leading-6 text-ink-muted transition-[grid-template-rows,opacity,margin] duration-300 ${
                open ? "mt-2 grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
              }`}
            >
              <span className="overflow-hidden">{principle.copy}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
/* --------------------------------------------------------- workflow rail -- */
const STAGES = [
  { stage: "Draft", detail: "You or SocialApp write it. You can still edit. Nothing is queued.", tone: "bg-ink/25" },
  { stage: "Review", detail: "The draft waits for you to decide.", tone: "bg-warning" },
  { stage: "Approved", detail: "You said yes. It can now be scheduled.", tone: "bg-primary-700" },
  { stage: "Scheduled", detail: "It has a date and time and shows on your calendar.", tone: "bg-primary-500" },
  { stage: "Published", detail: "Marked published only after the platform confirms it. Needs a connected account.", tone: "bg-success" },
];
/**
 * The post journey: a horizontal rail on wide screens and a readable vertical
 * list below that, so the copy never has to shrink.
 */
export function WorkflowRail() {
  const [activeIndex, setActiveIndex] = useState(1);
  return (
    <div className="mt-10">
      {/* Wide screens: connected rail. */}
      <div className="hidden lg:block">
        <div className="relative">
          <span aria-hidden="true" className="absolute left-0 right-0 top-[11px] h-0.5 bg-ink/10" />
          <ol className="relative grid grid-cols-5 gap-4">
            {STAGES.map((stage, index) => {
              const active = index === activeIndex;
              return (
                <li key={stage.stage}>
                  <button
                    type="button"
                    onMouseEnter={() => setActiveIndex(index)}
                    onFocus={() => setActiveIndex(index)}
                    onClick={() => setActiveIndex(index)}
                    aria-expanded={active}
                    className="w-full text-left"
                  >
                    <span className="flex items-center gap-2">
                      <span
                        aria-hidden="true"
                        className={`h-6 w-6 shrink-0 rounded-full ring-4 ring-surface transition-transform duration-200 ${stage.tone} ${
                          active ? "scale-110" : ""
                        }`}
                      />
                      <span aria-hidden="true" className="font-display text-xs font-semibold text-ink-muted">
                        0{index + 1}
                      </span>
                    </span>
                    <span
                      className={`mt-3 block font-display text-lg font-semibold transition-colors ${
                        active ? "text-primary-900" : "text-ink"
                      }`}
                    >
                      {stage.stage}
                    </span>
                    <span
                      className={`mt-1.5 block text-sm leading-6 transition-opacity duration-300 ${
                        active ? "text-ink-muted opacity-100" : "text-ink-muted/60 opacity-80"
                      }`}
                    >
                      {stage.detail}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
      {/* Narrow screens: vertical list with a connecting spine. */}
      <ol className="relative space-y-4 lg:hidden">
        <span aria-hidden="true" className="absolute left-3 top-2 bottom-2 w-px bg-ink/10" />
        {STAGES.map((stage, index) => (
          <li key={stage.stage} className="relative flex gap-4 pl-0">
            <span aria-hidden="true" className={`mt-1 h-6 w-6 shrink-0 rounded-full ring-4 ring-surface ${stage.tone}`} />
            <div className="min-w-0 flex-1 rounded-xl border border-ink/15 bg-surface-raised p-4">
              <div className="flex items-baseline justify-between gap-3">
                <h3 className="font-display text-lg font-semibold text-primary-900">{stage.stage}</h3>
                <span className="font-display text-xs font-semibold text-primary-700">0{index + 1}</span>
              </div>
              <p className="mt-2 text-sm leading-6 text-ink-muted">{stage.detail}</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
/* --------------------------------------------------------- Redesigned About Us -- */

export function AboutStats() {
  // These were invented traction numbers (10M+ posts, 25k+ brands, 1.5M hours
  // saved, 120+ countries). The product has no such usage, so they were a plain
  // untruth on a page whose whole pitch is that nothing is fabricated.
  //
  // Replaced with facts that are checkable in the codebase:
  //   7  = SocialPlatform enum members (schema.prisma)
  //   16 = ContentType enum members
  //   9  = PostStatus enum members, the server-enforced workflow states
  // The approval claim is enforced by the state machine, not a marketing line:
  // publish requires status SCHEDULED, which requires APPROVED.
  const stats = [
    { label: "Platforms sized for", value: "7" },
    { label: "Content formats", value: "16" },
    { label: "Workflow states enforced", value: "9" },
    { label: "Posts published without approval", value: "0" },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-8">
      {stats.map((stat, i) => (
        <div 
          key={stat.label} 
          className="group relative overflow-hidden rounded-3xl border border-white/10 bg-white/5 p-8 text-center transition-all duration-500 hover:-translate-y-2 hover:bg-white/10"
        >
          <div className="absolute -inset-2 bg-gradient-to-br from-primary-400/0 to-primary-400/20 opacity-0 blur-xl transition-opacity duration-500 group-hover:opacity-100" />
          <p className="relative font-display text-4xl sm:text-5xl font-bold text-white tracking-tight">
            {stat.value}
          </p>
          <p className="relative mt-3 text-sm font-semibold uppercase tracking-widest text-primary-300">
            {stat.label}
          </p>
        </div>
      ))}
    </div>
  );
}

const CORE_VALUES = [
  {
    title: "Authenticity First",
    description: "We believe AI should amplify your unique brand voice, not replace it with generic corporate speak.",
    icon: "✧",
  },
  {
    title: "Absolute Transparency",
    description: "No hidden prompt engineering. You see exactly what goes into the model, what comes out, and what it costs.",
    icon: "⚲",
  },
  {
    title: "Human in the Loop",
    description: "Our software drafts, but you decide. Nothing is ever published to your audience without explicit human approval.",
    icon: "⎋",
  },
  {
    title: "Built for Creators",
    description: "We don't build for the enterprise boardroom. We build for the owner-operator hustling to grow their business.",
    icon: "✦",
  },
];

export function AboutValues() {
  return (
    <div className="grid gap-6 sm:grid-cols-2">
      {CORE_VALUES.map((value, i) => (
        <div 
          key={value.title}
          className="group flex flex-col justify-between rounded-[2rem] border border-white/10 bg-white/5 p-8 sm:p-10 transition-all duration-500 hover:border-primary-500/50 hover:bg-primary-900/50 hover:shadow-2xl hover:shadow-primary-500/20"
        >
          <span className="text-4xl text-primary-400 transition-transform duration-500 group-hover:scale-125 group-hover:rotate-12">
            {value.icon}
          </span>
          <div className="mt-8">
            <h4 className="font-display text-2xl font-semibold text-white">{value.title}</h4>
            <p className="mt-4 text-lg leading-relaxed text-white/70">
              {value.description}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}
