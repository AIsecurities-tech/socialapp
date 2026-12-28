"use client";

import { useState, useEffect } from "react";
import { PageHeader, ErrorBlock } from "@/components/dashboard/PageShell";
import { useRouter } from "next/navigation";

interface Product {
  id: string;
  name: string;
  description: string | null;
}

export default function ProductShowcasePage() {
  const router = useRouter();
  const [productName, setProductName] = useState("");
  const [features, setFeatures] = useState("");
  const [callToAction, setCallToAction] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [dbProducts, setDbProducts] = useState<Product[]>([]);

  useEffect(() => {
    fetch("/api/products")
      .then(res => res.json())
      .then(data => {
        if (data.products) setDbProducts(data.products);
      })
      .catch(() => undefined);
  }, []);

  const handleProductSelect = (name: string) => {
    setProductName(name);
    const p = dbProducts.find(x => x.name === name);
    if (p && p.description) {
      setFeatures(p.description);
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
          name: `Product: ${productName}`,
          goal: "Drive product awareness and sales conversions",
          moduleType: "PRODUCT",
          inputs: { productName, features, callToAction },
          platforms: ["INSTAGRAM", "TWITTER"]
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
        title="Product Showcase" 
        description="Highlight a specific product or feature in a way that resonates with your brand's core audience."
      />

      <form onSubmit={handleSubmit} className="card-surface mt-6 p-6">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-ink">Product Name / Feature</label>
            <input 
              required
              list="product-options"
              value={productName}
              onChange={(e) => handleProductSelect(e.target.value)}
              placeholder="e.g., The Ultimate Travel Backpack"
              className="mt-1 block w-full rounded-md border border-ink/20 p-2 text-ink"
            />
            <datalist id="product-options">
              {dbProducts.map(p => (
                <option key={p.id} value={p.name} />
              ))}
            </datalist>
          </div>
          <div>
            <label className="block text-sm font-medium text-ink">Key Highlights / Features</label>
            <textarea 
              rows={3}
              required
              value={features}
              onChange={(e) => setFeatures(e.target.value)}
              placeholder="What makes this product special?"
              className="mt-1 block w-full rounded-md border border-ink/20 p-2 text-ink"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-ink">Specific CTA (Optional)</label>
            <input 
              value={callToAction}
              onChange={(e) => setCallToAction(e.target.value)}
              placeholder="e.g., Shop now at link in bio"
              className="mt-1 block w-full rounded-md border border-ink/20 p-2 text-ink"
            />
          </div>
          
          {error && <ErrorBlock message={error} />}

          <button 
            type="submit" 
            disabled={loading}
            className="rounded-lg bg-primary-700 px-4 py-2 font-semibold text-white hover:bg-primary-900 disabled:opacity-50"
          >
            {loading ? "Submitting..." : "Generate Showcase ✨"}
          </button>
        </div>
      </form>
    </div>
  );
}