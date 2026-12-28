"use client";

import { useState, useEffect } from "react";
import { PageHeader, LoadingBlock, ErrorBlock } from "@/components/dashboard/PageShell";

interface Festival {
  id: string;
  name: string;
  date: string;
}

export default function FestivalMarketingPage() {
  const [festivalName, setFestivalName] = useState("");
  const [goal, setGoal] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const [dbFestivals, setDbFestivals] = useState<Festival[]>([]);

  useEffect(() => {
    fetch("/api/festivals")
      .then(res => res.json())
      .then(data => {
        if (data.festivals) setDbFestivals(data.festivals);
      })
      .catch(() => undefined);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(false);

    try {
      const res = await fetch("/api/ai-marketing/generate", {
        method: "POST",
        body: JSON.stringify({
          brandId: "auto-detect", // In a real implementation this would come from a brand selector context
          name: `Festival: ${festivalName}`,
          goal,
          moduleType: "FESTIVAL",
          inputs: { festivalName },
          platforms: ["INSTAGRAM", "LINKEDIN"]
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
        title="Festival Marketing" 
        description="Launch an AI-powered campaign for an upcoming holiday or festival. Your brand's voice and business context will automatically be applied."
      />

      <form onSubmit={handleSubmit} className="card-surface mt-6 p-6">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-ink">Which Festival/Holiday?</label>
            <input 
              required
              list="festival-options"
              value={festivalName}
              onChange={(e) => setFestivalName(e.target.value)}
              placeholder="Start typing or select a festival..."
              className="mt-1 block w-full rounded-md border border-ink/20 p-2 text-ink"
            />
            <datalist id="festival-options">
              {dbFestivals.map(f => (
                <option key={f.id} value={f.name} />
              ))}
            </datalist>
            <p className="mt-1 text-xs text-ink-muted">Select from the list or type your own local festival.</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-ink">Campaign Goal</label>
            <input 
              required
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              placeholder="e.g., Drive 20% more foot traffic to the store"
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
            {loading ? "Generating..." : "Generate Festival Campaign ✨"}
          </button>
        </div>
      </form>
    </div>
  );
}
