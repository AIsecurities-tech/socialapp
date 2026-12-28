"use client";

import { useState } from "react";
import { PageHeader, ErrorBlock } from "@/components/dashboard/PageShell";
import { useRouter } from "next/navigation";

export default function HiringPage() {
  const router = useRouter();
  const [roleTitle, setRoleTitle] = useState("");
  const [requirements, setRequirements] = useState("");
  const [benefits, setBenefits] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/ai-marketing/generate", {
        method: "POST",
        body: JSON.stringify({
          brandId: "auto-detect", 
          name: `Hiring: ${roleTitle}`,
          goal: "Attract qualified candidates to apply for the open role",
          moduleType: "HIRING",
          inputs: { roleTitle, requirements, benefits },
          platforms: ["LINKEDIN", "TWITTER"]
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Generation failed");

      router.push("/dashboard/ai-marketing/campaigns");
    } catch (err: any) {
      setError(err.message);
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl p-6">
      <PageHeader 
        eyebrow="AI Marketing"
        title="Apply Now / Hiring" 
        description="Create compelling job announcements that reflect your brand identity and attract top talent."
      />

      <form onSubmit={handleSubmit} className="card-surface mt-6 p-6">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-ink">Role Title</label>
            <input 
              required
              value={roleTitle}
              onChange={(e) => setRoleTitle(e.target.value)}
              placeholder="e.g., Senior Frontend Engineer"
              className="mt-1 block w-full rounded-md border border-ink/20 p-2 text-ink"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-ink">Key Requirements</label>
            <textarea 
              rows={3}
              required
              value={requirements}
              onChange={(e) => setRequirements(e.target.value)}
              placeholder="e.g., 5+ years React, experience with Next.js..."
              className="mt-1 block w-full rounded-md border border-ink/20 p-2 text-ink"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-ink">Benefits & Perks (Optional)</label>
            <textarea 
              rows={2}
              value={benefits}
              onChange={(e) => setBenefits(e.target.value)}
              placeholder="e.g., Remote first, 4-day work week..."
              className="mt-1 block w-full rounded-md border border-ink/20 p-2 text-ink"
            />
          </div>
          
          {error && <ErrorBlock message={error} />}

          <button 
            type="submit" 
            disabled={loading}
            className="rounded-lg bg-primary-700 px-4 py-2 font-semibold text-white hover:bg-primary-900 disabled:opacity-50"
          >
            {loading ? "Submitting..." : "Generate Hiring Campaign ✨"}
          </button>
        </div>
      </form>
    </div>
  );
}