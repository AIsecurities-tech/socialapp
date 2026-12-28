"use client";

import { useState, useEffect } from "react";
import { PageHeader, ErrorBlock } from "@/components/dashboard/PageShell";
import { useRouter } from "next/navigation";

export default function OffersPage() {
  const router = useRouter();
  const [offerTitle, setOfferTitle] = useState("");
  const [discount, setDiscount] = useState("");
  const [duration, setDuration] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [dbOffers, setDbOffers] = useState<any[]>([]);

  useEffect(() => {
    fetch("/api/offers")
      .then(res => res.json())
      .then(data => {
        if (data.offers) setDbOffers(data.offers);
      })
      .catch(() => undefined);
  }, []);

  const handleOfferSelect = (title: string) => {
    setOfferTitle(title);
    const o = dbOffers.find(x => x.title === title || x.name === title);
    if (o) {
      if (o.discount || o.value) setDiscount(o.discount || o.value);
      if (o.duration || o.expiry) setDuration(o.duration || o.expiry);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/ai-marketing/generate", {
        method: "POST",
        body: JSON.stringify({
          brandId: "auto-detect", 
          name: `Offer: ${offerTitle}`,
          goal: "Drive immediate urgency and conversion",
          moduleType: "OFFER",
          inputs: { offerTitle, discount, duration },
          platforms: ["TWITTER", "INSTAGRAM", "LINKEDIN"]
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
        title="Offers & Promos" 
        description="Craft urgency-driven promotional content for your latest discounts and offers."
      />

      <form onSubmit={handleSubmit} className="card-surface mt-6 p-6">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-ink">Offer Title</label>
            <input 
              required
              list="offer-options"
              value={offerTitle}
              onChange={(e) => handleOfferSelect(e.target.value)}
              placeholder="e.g., End of Summer Flash Sale"
              className="mt-1 block w-full rounded-md border border-ink/20 p-2 text-ink"
            />
            <datalist id="offer-options">
              {dbOffers.map((o, idx) => (
                <option key={idx} value={o.title || o.name || ""} />
              ))}
            </datalist>
          </div>
          <div>
            <label className="block text-sm font-medium text-ink">Discount/Value Details</label>
            <input 
              required
              value={discount}
              onChange={(e) => setDiscount(e.target.value)}
              placeholder="e.g., 20% off all apparel with code SUMMER20"
              className="mt-1 block w-full rounded-md border border-ink/20 p-2 text-ink"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-ink">Duration / Expiry (Optional)</label>
            <input 
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
              placeholder="e.g., Ends Friday at Midnight"
              className="mt-1 block w-full rounded-md border border-ink/20 p-2 text-ink"
            />
          </div>
          
          {error && <ErrorBlock message={error} />}

          <button 
            type="submit" 
            disabled={loading}
            className="rounded-lg bg-primary-700 px-4 py-2 font-semibold text-white hover:bg-primary-900 disabled:opacity-50"
          >
            {loading ? "Submitting..." : "Generate Promo Campaign ✨"}
          </button>
        </div>
      </form>
    </div>
  );
}