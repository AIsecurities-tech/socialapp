"use client";

import { useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { PageHeader } from "@/components/dashboard/PageShell";

interface Overview {
  workspace: { name: string };
  brand: { name: string };
  plan: { name: string; credits: number } | null;
  stats: { creditBalance: number; pendingApproval: number; scheduled: number; drafts: number; connectedAccounts: number };
}

interface BrandPayload {
  brand: {
    name: string;
    website: string | null;
    industry: string | null;
    tone: string | null;
    targetAudience: string | null;
    assets: unknown[];
    knowledge: { products: string[]; services: string[] } | null;
  };
}

interface PostsPayload {
  counts?: Record<string, number>;
}

interface Task {
  id: string;
  title: string;
  description: string;
  done: boolean;
  href: string;
  cta: string;
}

export function GettingStartedClient({ overview, brand, counts }: { overview: Overview, brand: BrandPayload["brand"], counts: Record<string, number> }) {
  const router = useRouter();
  const load = () => {
    router.refresh();
  };

  const totalPosts = Object.values(counts).reduce((sum, value) => sum + value, 0);
  const knowledgeFilled = Boolean(
    brand?.knowledge && ((brand.knowledge.products?.length || 0) > 0 || (brand.knowledge.services?.length || 0) > 0)
  );

  const tasks: Task[] = [
    {
      id: "brand",
      title: "Confirm your brand basics",
      description: "Industry, website, and audience are reused by every generation. Filling them in raises output quality immediately.",
      done: Boolean(brand?.industry && brand?.targetAudience),
      href: "/dashboard/brand",
      cta: "Open Brand Brain",
    },
    {
      id: "knowledge",
      title: "Add products, services, and brand rules",
      description: "The Brand Brain stores what you sell and the words to use or avoid, so drafts arrive on-message.",
      done: knowledgeFilled,
      href: "/dashboard/brand?tab=guidelines",
      cta: "Add brand knowledge",
    },
    {
      id: "assets",
      title: "Upload brand assets",
      description: "Logos and reference imagery let visual generations stay recognisably yours.",
      done: (brand?.assets?.length ?? 0) > 0,
      href: "/dashboard/brand?tab=assets",
      cta: "Manage assets",
    },
    {
      id: "create",
      title: "Generate your first content",
      description: "Pick a creation module and run one preset. Everything lands in Content as a draft for review.",
      done: totalPosts > 0,
      href: "/dashboard/create",
      cta: "Start creating",
    },
    {
      id: "review",
      title: "Review and approve a draft",
      description: "Nothing leaves review on its own. Approving a draft is what makes it schedulable.",
      done: (counts.APPROVED ?? 0) + (counts.SCHEDULED ?? 0) + (counts.PUBLISHED ?? 0) > 0,
      href: "/dashboard/content?status=REVIEW",
      cta: "Open review queue",
    },
    {
      id: "schedule",
      title: "Schedule a post on the calendar",
      description: "Approved content can be placed on the calendar to build a consistent posting rhythm.",
      done: (counts.SCHEDULED ?? 0) + (counts.PUBLISHED ?? 0) > 0,
      href: "/dashboard/calendar",
      cta: "Open calendar",
    },
    {
      id: "social",
      title: "Review platform connections",
      description: "See exactly which platforms support direct publishing in this deployment and which need manual export.",
      done: overview.stats.connectedAccounts > 0,
      href: "/dashboard/social",
      cta: "Check connections",
    },
  ];

  const completed = tasks.filter((task) => task.done).length;
  const percentage = Math.round((completed / tasks.length) * 100);

  return (
    <div>
      <PageHeader
        eyebrow="Home"
        title="Getting started"
        description={`A short setup path for ${overview.brand.name}. Each item reflects real data in your workspace, so it ticks itself off as you work.`}
      />

      <section aria-labelledby="progress-title" className="card-surface mb-8 p-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 id="progress-title" className="font-display text-xl font-semibold text-ink">
              {completed} of {tasks.length} complete
            </h2>
            <p className="mt-1 text-sm text-ink-muted">
              {completed === tasks.length
                ? "Setup is done. From here, Create and Calendar are the day-to-day screens."
                : "Work through whatever is still open. Nothing here is mandatory to use the product."}
            </p>
          </div>
          <p className="font-display text-3xl font-semibold text-primary-700">{percentage}%</p>
        </div>
        <div
          className="mt-4 h-2 overflow-hidden rounded-full bg-ink/10"
          role="progressbar"
          aria-valuenow={percentage}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Setup completion"
        >
          <div className="h-full rounded-full bg-primary-700 transition-[width]" style={{ width: `${percentage}%` }} />
        </div>
      </section>

      <ol className="space-y-3">
        {tasks.map((task, index) => (
          <li
            key={task.id}
            className={`flex flex-col gap-4 rounded-xl border p-5 sm:flex-row sm:items-center sm:justify-between ${
              task.done ? "border-success/25 bg-success/5" : "border-ink/15 bg-surface-raised"
            }`}
          >
            <div className="flex items-start gap-4">
              <span
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
                  task.done ? "bg-success text-white" : "bg-ink/10 text-ink-muted"
                }`}
              >
                <span aria-hidden="true">{task.done ? "✓" : index + 1}</span>
                <span className="sr-only">{task.done ? "Complete" : "Not started"}</span>
              </span>
              <div>
                <h3 className="font-semibold text-ink">{task.title}</h3>
                <p className="mt-1 max-w-2xl text-sm leading-6 text-ink-muted">{task.description}</p>
              </div>
            </div>
            <Link
              href={task.href}
              className="shrink-0 rounded-lg border border-ink/15 bg-surface px-4 py-2.5 text-sm font-medium text-ink hover:bg-ink/5 sm:ml-4"
            >
              {task.cta}
            </Link>
          </li>
        ))}
      </ol>

      <section aria-labelledby="plan-title" className="mt-8 rounded-xl border border-ink/15 bg-surface-raised p-6">
        <h2 id="plan-title" className="font-display text-lg font-semibold text-ink">
          Your plan
        </h2>
        <p className="mt-2 text-sm leading-6 text-ink-muted">
          {overview.plan
            ? `${overview.plan.name} — ${overview.stats.creditBalance.toLocaleString()} credits remaining of ${overview.plan.credits.toLocaleString()} allocated.`
            : "No plan is attached to this workspace yet."}
        </p>
        <Link href="/dashboard/billing" className="mt-4 inline-block text-sm font-semibold text-primary-700 underline underline-offset-2">
          View billing and usage
        </Link>
      </section>
    </div>
  );
}
