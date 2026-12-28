"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CategoryTile } from "@socialapp/design-system";
import { PageHeader } from "@/components/dashboard/PageShell";

interface CreationModule {
  id: string;
  name: string;
  desc: string;
  icon: string;
  href: string;
  comingSoon?: boolean;
}

const MODULES: CreationModule[] = [
  { id: "social-post", name: "Social Post", desc: "Standard caption & image for any platform", icon: "S", href: "/dashboard/ai-marketing/create-post" },
  { id: "promotional", name: "Promotional Creative", desc: "Design a visually striking promotion", icon: "P", href: "/dashboard/content/creative" },
  { id: "product", name: "Product Post", desc: "Feature a specific product", icon: "🛍️", href: "/dashboard/ai-marketing/product" },
  { id: "offer", name: "Offer", desc: "Announce a discount or special", icon: "🏷️", href: "/dashboard/ai-marketing/offers" },
  { id: "festival", name: "Festival Post", desc: "Celebrate upcoming holidays", icon: "🎉", href: "/dashboard/ai-marketing/festival" },
  { id: "testimonial", name: "Testimonial", desc: "Turn a review into a post", icon: "⭐", href: "/dashboard/ai-marketing/reviews" },
  { id: "hiring", name: "Hiring Post", desc: "Recruit for an open role", icon: "👋", href: "/dashboard/ai-marketing/hiring" },
  { id: "content-idea", name: "Content Idea", desc: "Brainstorm fresh concepts", icon: "💡", href: "/dashboard/ai-marketing/ideas" },
  { id: "reel", name: "Reel", desc: "Scripts and video concepts", icon: "🎬", href: "/dashboard/create/video", comingSoon: true },
  { id: "carousel", name: "Carousel", desc: "Multi-slide educational content", icon: "🖼️", href: "/dashboard/create/structured", comingSoon: true },
  { id: "story", name: "Story", desc: "Vertical ephemeral content", icon: "📱", href: "/dashboard/create/visual", comingSoon: true },
  { id: "ad", name: "Ad", desc: "Performance marketing creatives", icon: "📈", href: "/dashboard/create/visual", comingSoon: true },
];

export default function CreateHubPage() {
  const router = useRouter();
  const [running, setRunning] = useState(false);
  const [status, setStatus] = useState<{ message: string; type: "info" | "success" | "error" } | null>(null);

  async function createMyMonth() {
    setRunning(true);
    setStatus({ message: "Queueing a balanced month of content…", type: "info" });
    try {
      const response = await fetch("/api/ai/bulk-generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ count: 30, platforms: ["INSTAGRAM", "LINKEDIN", "X"] }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(typeof data.error === "string" ? data.error : "Bulk generation failed.");
      setStatus({ message: `Queued ${data.enqueued} generation jobs. Track them in Content.`, type: "success" });
    } catch (caught) {
      setStatus({ message: caught instanceof Error ? caught.message : "Bulk generation failed.", type: "error" });
    } finally {
      setRunning(false);
    }
  }

  return (
    <div>
      <PageHeader
        eyebrow="Create"
        title="What would you like to create today?"
        description="Choose a content type below to generate brand-aware creatives instantly."
        action={
          <Link href="/dashboard/content" className="rounded-lg border border-ink/15 bg-surface-raised px-4 py-2.5 text-sm font-medium text-ink hover:bg-ink/5">
            View all content
          </Link>
        }
      />

      {status && (
        <div
          role={status.type === "error" ? "alert" : "status"}
          className={`mb-8 rounded-lg border p-4 text-sm ${
            status.type === "success"
              ? "border-success/25 bg-success/10 text-success"
              : status.type === "error"
                ? "border-error/25 bg-error/10 text-error"
                : "border-primary-700/25 bg-primary-50 text-primary-900"
          }`}
        >
          {status.message}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-4">
        <div className="lg:col-span-3">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {MODULES.map((module) => (
              <CategoryTile
                key={module.id}
                id={module.id}
                name={module.name}
                desc={module.desc}
                icon={module.icon}
                comingSoon={module.comingSoon ?? false}
                onClick={module.comingSoon ? undefined : () => router.push(module.href)}
              />
            ))}
          </div>
        </div>

        <div>
          <div className="rounded-xl border border-accent/25 bg-accent/5 p-6 sticky top-6">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-lg bg-accent/15 text-xl text-accent" aria-hidden="true">✦</div>
            <h3 className="font-display text-lg font-semibold text-ink">Create My Month</h3>
            <p className="mt-2 text-sm leading-6 text-ink-muted">
              Generate a full 30-day content calendar tailored to your business, products, and upcoming festivals.
            </p>
            <button
              type="button"
              onClick={createMyMonth}
              disabled={running}
              className="mt-6 w-full rounded-lg bg-accent px-4 py-3 text-sm font-semibold text-white transition-[filter] hover:brightness-95 disabled:cursor-wait disabled:opacity-60"
            >
              {running ? "Queueing…" : "Run autopilot (30 credits)"}
            </button>
            <p className="mt-3 text-[11px] leading-5 text-ink-muted">
              Generates a balanced mix of promotional, educational, and engaging posts.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
