"use client";

import { useState } from "react";
import { PageHeader, ErrorBlock } from "@/components/dashboard/PageShell";
import { useRouter } from "next/navigation";

export default function CreatePostPage() {
  const router = useRouter();
  const [topic, setTopic] = useState("");
  const [goal, setGoal] = useState("");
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
          name: `Post: ${topic.substring(0, 30)}...`,
          goal,
          moduleType: "CREATE_POST",
          inputs: { topic },
          platforms: ["TWITTER", "LINKEDIN"]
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
        title="Create a Post" 
        description="Generate a highly engaging, business-aware social post on any topic."
      />

      <form onSubmit={handleSubmit} className="card-surface mt-6 p-6">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-ink">What should the post be about?</label>
            <textarea 
              required
              rows={3}
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g., Share our new summer collection behind the scenes..."
              className="mt-1 block w-full rounded-md border border-ink/20 p-2 text-ink"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-ink">Goal (Optional)</label>
            <input 
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              placeholder="e.g., Get people to click the link in bio"
              className="mt-1 block w-full rounded-md border border-ink/20 p-2 text-ink"
            />
          </div>
          
          {error && <ErrorBlock message={error} />}

          <button 
            type="submit" 
            disabled={loading}
            className="rounded-lg bg-primary-700 px-4 py-2 font-semibold text-white hover:bg-primary-900 disabled:opacity-50"
          >
            {loading ? "Submitting..." : "Generate Post ✨"}
          </button>
        </div>
      </form>
    </div>
  );
}