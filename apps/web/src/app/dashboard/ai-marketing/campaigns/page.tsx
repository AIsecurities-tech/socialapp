"use client";

import { useEffect, useState } from "react";
import { PageHeader, LoadingBlock, ErrorBlock, EmptyState } from "@/components/dashboard/PageShell";

interface Variant {
  id: string;
  platform: string;
  caption: string | null;
  hashtags: string[];
}

interface Post {
  id: string;
  status: string;
  contentType: string;
  variants: Variant[];
  media: Array<{ id: string; type: string; url: string; provider: string | null }>;
}

interface Campaign {
  id: string;
  name: string;
  goal: string | null;
  createdAt: string;
  posts: Post[];
}

export default function CampaignsPage() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchCampaigns = async () => {
    try {
      const res = await fetch("/api/ai-marketing/campaigns");
      if (!res.ok) throw new Error("Failed to load campaigns");
      const data = await res.json();
      setCampaigns(data.campaigns);
      setError(null);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCampaigns();
  }, []);

  useEffect(() => {
    // Check if any campaign is actively generating
    const isGenerating = campaigns.some(c => c.posts.some(p => p.status === "DRAFT" || p.status === "GENERATING"));
    
    if (isGenerating) {
      const interval = setInterval(() => {
        if (document.visibilityState === "visible") {
          fetchCampaigns();
        }
      }, 5000);
      return () => clearInterval(interval);
    }
  }, [campaigns]);

  return (
    <div className="mx-auto max-w-5xl p-6">
      <PageHeader 
        eyebrow="AI Marketing"
        title="My Campaigns" 
        description="View and manage your generated AI marketing campaigns. Content will appear here as it finishes generating."
      />

      <div className="mt-8 space-y-6">
        {loading ? <LoadingBlock label="Loading campaigns" /> : error ? <ErrorBlock message={error} /> : campaigns.length === 0 ? (
          <EmptyState title="No campaigns yet" description="Generate your first campaign using one of the AI Marketing modules." />
        ) : (
          campaigns.map((campaign) => {
            // Compute campaign status based on its posts
            const isGenerating = campaign.posts.some(p => p.status === "DRAFT" || p.status === "GENERATING");
            const isFailed = campaign.posts.some(p => p.status === "FAILED");
            
            let statusBadge = <span className="rounded-full bg-success/10 px-2 py-1 text-xs font-semibold text-success">Ready</span>;
            if (isFailed) statusBadge = <span className="rounded-full bg-error/10 px-2 py-1 text-xs font-semibold text-error">Failed</span>;
            else if (isGenerating) statusBadge = <span className="rounded-full bg-warning/10 px-2 py-1 text-xs font-semibold text-warning animate-pulse">Processing...</span>;

            return (
              <div key={campaign.id} className="card-surface p-6">
                <div className="flex justify-between items-start border-b border-ink/10 pb-4">
                  <div>
                    <h3 className="text-lg font-bold text-ink">{campaign.name}</h3>
                    {campaign.goal && <p className="text-sm text-ink-muted">Goal: {campaign.goal}</p>}
                    <p className="text-xs text-ink-muted mt-1">{new Date(campaign.createdAt).toLocaleString()}</p>
                  </div>
                  {statusBadge}
                </div>

                <div className="mt-4 space-y-4">
                  {campaign.posts.map((post) => (
                    <div key={post.id} className="rounded-lg bg-surface p-4 border border-ink/10">
                      <div className="flex items-center gap-2 mb-3">
                        <span className="text-xs font-semibold uppercase text-ink-muted">{post.contentType}</span>
                        <span className="text-xs text-ink-muted px-2 py-0.5 rounded-full border border-ink/20">{post.status}</span>
                      </div>
                      
                      {post.media && post.media.length > 0 && (
                        <div className="mb-4">
                          <p className="text-xs font-bold text-primary-600 mb-2">Generated Media</p>
                          <div className="flex flex-wrap gap-2">
                            {post.media.filter(m => m.type === "image").map(m => (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img key={m.id} src={m.url} alt="Generated" className="h-32 w-auto rounded border border-ink/10" />
                            ))}
                          </div>
                        </div>
                      )}
                      
                      {post.variants.length > 0 ? (
                        <div className="grid gap-4 md:grid-cols-2">
                          {post.variants.map((variant) => (
                            <div key={variant.id} className="p-3 bg-white dark:bg-black rounded border border-ink/5">
                               <p className="text-xs font-bold text-primary-600 mb-2">{variant.platform}</p>
                               {variant.caption ? (
                                 <>
                                  <p className="text-sm text-ink whitespace-pre-wrap">{variant.caption}</p>
                                  {variant.hashtags.length > 0 && (
                                    <p className="text-xs text-primary-500 mt-2">{variant.hashtags.join(" ")}</p>
                                  )}
                                 </>
                               ) : (
                                 <p className="text-xs text-ink-muted italic">Waiting for AI...</p>
                               )}
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-sm text-ink-muted">No variants created.</p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}