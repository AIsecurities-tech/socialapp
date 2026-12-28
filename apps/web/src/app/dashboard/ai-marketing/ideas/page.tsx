"use client";

import { useState } from "react";
import { PageHeader, ErrorBlock } from "@/components/dashboard/PageShell";

export default function IdeasMarketingPage() {
  const [topic, setTopic] = useState("");
  const [goal, setGoal] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true); setError(null); setSuccess(false);

    try {
      const res = await fetch("/api/ai-marketing/generate", {
        method: "POST",
        body: JSON.stringify({
          brandId: "auto-detect",
          name: `Content Idea: ${topic}`,
          goal: goal || "Educate and engage the audience",
          moduleType: "IDEAS",
          inputs: { topic },
          platforms: ["INSTAGRAM", "LINKEDIN", "FACEBOOK"]
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Generation failed");

      setSuccess(true);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl p-6">
      <PageHeader 
        eyebrow="AI Marketing"
        title="Content Ideas" 
        description="Have a rough idea for a post? Enter a topic and let AI draft a full campaign optimized for your social channels."
      />

      <form onSubmit={handleSubmit} className="card-surface mt-6 p-6">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-ink">Topic / Idea</label>
            <textarea 
              required
              rows={3}
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g., Share our top 5 tips for organizing a workspace..."
              className="mt-1 block w-full rounded-md border border-ink/20 p-2 text-ink"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-ink">Campaign Goal (Optional)</label>
            <input 
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              placeholder="e.g., Educate audience, drive newsletter signups"
              className="mt-1 block w-full rounded-md border border-ink/20 p-2 text-ink"
            />
          </div>
          
          {error && <ErrorBlock message={error} />}
          {success && <p className="text-success text-sm font-semibold mt-2">Campaign generated! Check &apos;My Campaigns&apos; to review the content variants.</p>}

          <button 
            type="submit" 
            disabled={loading}
            className="rounded-lg bg-primary-700 px-4 py-2 font-semibold text-white hover:bg-primary-900 disabled:opacity-50"
          >
            {loading ? "Generating..." : "Generate Content ✨"}
          </button>
        </div>
      </form>
    </div>
  );
}
