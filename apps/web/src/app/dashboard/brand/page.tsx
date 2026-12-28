"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { EmptyState, ErrorBlock, LoadingBlock, PageHeader, Tabs, UnavailableState } from "@/components/dashboard/PageShell";
import { BusinessContextPayload } from "@socialapp/core/src/business/business-context.service";

const TABS = [
  { id: "brain", label: "Brand Brain" },
  { id: "intelligence", label: "Business Intelligence" },
  { id: "products", label: "Products" },
  { id: "services", label: "Services" },
  { id: "offers", label: "Offers" },
  { id: "assets", label: "Brand Assets" },
  { id: "guidelines", label: "Brand Guidelines" },
  { id: "analyzer", label: "Website/Instagram Analyzer" },
];

export default function BrandPage() {
  const tab = useSearchParams().get("tab") ?? "brain";
  const [profile, setProfile] = useState<BusinessContextPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const load = useCallback(async () => {
    setLoading(true); setError(null);
    try {
      const response = await fetch("/api/business-profile", { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Profile could not be loaded.");
      setProfile(data.profile);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Profile could not be loaded.");
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const saveProfile = async () => {
    if (!profile) return;
    setSaving(true); setError(null); setSuccess(false);
    try {
      const res = await fetch("/api/business-profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(profile),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save profile");
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleUpdate = (section: keyof BusinessContextPayload, field: string, value: any) => {
    if (!profile) return;
    setProfile({
      ...profile,
      [section]: {
        ...(profile[section] as any),
        [field]: value
      }
    });
  };

  return (
    <div>
      <PageHeader
        eyebrow="Brand & Business"
        title="Brand Brain"
        description="The saved context every generation reuses. Describe the business once; every request reuses it."
        action={
          <button 
            onClick={saveProfile}
            disabled={saving}
            className="rounded-lg bg-primary-700 px-4 py-2.5 text-center text-sm font-semibold text-white hover:bg-primary-900 disabled:opacity-50"
          >
            {saving ? "Saving..." : "Save Changes"}
          </button>
        }
      />
      <Tabs tabs={TABS} current={tab} basePath="/dashboard/brand" />

      {success && (
        <div className="mb-6 rounded-lg bg-success/10 p-4 border border-success/20 text-success">
          Changes saved successfully.
        </div>
      )}

      {loading ? <LoadingBlock label="Loading Brand Brain" /> : error && !profile ? <ErrorBlock message={error} onRetry={() => void load()} /> : profile ? (
        <div className="mt-6">
          {tab === "brain" && (
            <div className="space-y-8">
              <section className="card-surface p-6">
                <h2 className="font-display text-lg font-semibold text-ink mb-4">Business Information</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-ink-muted">Business Name</label>
                    <input type="text" className="mt-1 w-full rounded-md border border-ink/20 p-2 text-ink"
                      value={profile.businessProfile.name === "Unnamed Business" ? "" : profile.businessProfile.name}
                      onChange={e => handleUpdate("businessProfile", "name", e.target.value)} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-ink-muted">Industry</label>
                    <input type="text" className="mt-1 w-full rounded-md border border-ink/20 p-2 text-ink"
                      value={profile.businessProfile.industry || ""}
                      onChange={e => handleUpdate("businessProfile", "industry", e.target.value)} />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-ink-muted">Description</label>
                    <textarea rows={3} className="mt-1 w-full rounded-md border border-ink/20 p-2 text-ink"
                      value={profile.businessProfile.description || ""}
                      onChange={e => handleUpdate("businessProfile", "description", e.target.value)} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-ink-muted">Location</label>
                    <input type="text" className="mt-1 w-full rounded-md border border-ink/20 p-2 text-ink"
                      value={profile.businessProfile.location || ""}
                      onChange={e => handleUpdate("businessProfile", "location", e.target.value)} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-ink-muted">Website</label>
                    <input type="text" className="mt-1 w-full rounded-md border border-ink/20 p-2 text-ink"
                      value={profile.businessProfile.website || ""}
                      onChange={e => handleUpdate("businessProfile", "website", e.target.value)} />
                  </div>
                </div>
              </section>

              <section className="card-surface p-6">
                <h2 className="font-display text-lg font-semibold text-ink mb-4">Audience</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-ink-muted">Target Audience</label>
                    <textarea rows={2} className="mt-1 w-full rounded-md border border-ink/20 p-2 text-ink"
                      value={profile.audience.targetAudience || ""}
                      onChange={e => handleUpdate("audience", "targetAudience", e.target.value)} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-ink-muted">Target Locations</label>
                    <textarea rows={2} className="mt-1 w-full rounded-md border border-ink/20 p-2 text-ink"
                      value={profile.audience.targetLocations || ""}
                      onChange={e => handleUpdate("audience", "targetLocations", e.target.value)} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-ink-muted">Customer Segments</label>
                    <textarea rows={2} className="mt-1 w-full rounded-md border border-ink/20 p-2 text-ink"
                      value={profile.audience.customerSegments || ""}
                      onChange={e => handleUpdate("audience", "customerSegments", e.target.value)} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-ink-muted">Customer Problems & Needs</label>
                    <textarea rows={2} className="mt-1 w-full rounded-md border border-ink/20 p-2 text-ink"
                      value={profile.audience.customerProblems || ""}
                      onChange={e => handleUpdate("audience", "customerProblems", e.target.value)} />
                  </div>
                </div>
              </section>
            </div>
          )}

          {tab === "intelligence" && (
            <div className="card-surface p-5 mb-6">
              <h2 className="font-display text-lg font-semibold text-ink">Business Context Intelligence</h2>
              <p className="mt-2 text-sm text-ink-muted">Overview of your filled data.</p>
              <div className="mt-6 grid gap-6 lg:grid-cols-2">
                <div className="rounded-lg border border-ink/10 bg-surface p-4">
                   <h3 className="font-medium">Business Profile</h3>
                   <p className="mt-1 text-sm text-ink-muted">{profile.businessProfile.name} • {profile.businessProfile.industry || "No industry set"}</p>
                </div>
                <div className="rounded-lg border border-ink/10 bg-surface p-4">
                   <h3 className="font-medium">Brand Voice & Identity</h3>
                   <p className="mt-1 text-sm text-ink-muted">Tone: {profile.brandIdentity.tone || "Not set"}</p>
                </div>
                <div className="rounded-lg border border-ink/10 bg-surface p-4">
                   <h3 className="font-medium">Products & Services</h3>
                   <p className="mt-1 text-sm text-ink-muted">{profile.products.length} Products, {profile.services.length} Services</p>
                </div>
                <div className="rounded-lg border border-ink/10 bg-surface p-4">
                   <h3 className="font-medium">Audience Profile</h3>
                   <p className="mt-1 text-sm text-ink-muted">{profile.audience.targetAudience || "No audience defined"}</p>
                </div>
              </div>
            </div>
          )}

          {tab === "guidelines" && (
            <div className="space-y-6">
              <section className="card-surface p-6">
                <h2 className="font-display text-lg font-semibold text-ink mb-4">Brand Identity</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-ink-muted">Tone & Voice</label>
                    <input type="text" className="mt-1 w-full rounded-md border border-ink/20 p-2 text-ink"
                      value={profile.brandIdentity.tone || ""}
                      onChange={e => handleUpdate("brandIdentity", "tone", e.target.value)} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-ink-muted">Call to Action Style</label>
                    <input type="text" className="mt-1 w-full rounded-md border border-ink/20 p-2 text-ink"
                      value={profile.brandIdentity.ctaStyle || ""}
                      onChange={e => handleUpdate("brandIdentity", "ctaStyle", e.target.value)} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-ink-muted">Words to Use (comma separated)</label>
                    <input type="text" className="mt-1 w-full rounded-md border border-ink/20 p-2 text-ink"
                      value={profile.brandIdentity.wordsToUse?.join(", ") || ""}
                      onChange={e => handleUpdate("brandIdentity", "wordsToUse", e.target.value.split(",").map(s => s.trim()).filter(Boolean))} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-ink-muted">Words to Avoid (comma separated)</label>
                    <input type="text" className="mt-1 w-full rounded-md border border-ink/20 p-2 text-ink"
                      value={profile.brandIdentity.wordsToAvoid?.join(", ") || ""}
                      onChange={e => handleUpdate("brandIdentity", "wordsToAvoid", e.target.value.split(",").map(s => s.trim()).filter(Boolean))} />
                  </div>
                </div>
              </section>
            </div>
          )}

          {tab === "products" && (
            <div className="space-y-4">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-lg font-semibold text-ink">Manage Products</h2>
                <button 
                  onClick={() => setProfile({...profile, products: [...profile.products, { name: "New Product", description: "", price: "" }]})}
                  className="bg-primary-700 text-white px-3 py-1.5 rounded text-sm font-medium"
                >
                  + Add Product
                </button>
              </div>
              {profile.products.map((product: any, idx: number) => (
                <div key={idx} className="border border-ink/10 p-4 rounded-md bg-surface relative card-surface">
                  <button 
                    onClick={() => {
                      const newProducts = [...profile.products];
                      newProducts.splice(idx, 1);
                      setProfile({...profile, products: newProducts});
                    }}
                    className="absolute top-4 right-4 text-error text-sm font-medium"
                  >
                    Delete
                  </button>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-2">
                    <div>
                      <label className="block text-xs font-medium text-ink-muted">Product Name</label>
                      <input type="text" className="mt-1 w-full rounded-md border border-ink/20 p-2 text-ink text-sm" value={product.name} onChange={e => {
                        const p = [...profile.products]; p[idx].name = e.target.value; setProfile({...profile, products: p});
                      }} />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-ink-muted">Price</label>
                      <input type="text" className="mt-1 w-full rounded-md border border-ink/20 p-2 text-ink text-sm" value={product.price || ""} onChange={e => {
                        const p = [...profile.products]; p[idx].price = e.target.value; setProfile({...profile, products: p});
                      }} />
                    </div>
                    <div className="md:col-span-2">
                      <label className="block text-xs font-medium text-ink-muted">Description</label>
                      <textarea rows={2} className="mt-1 w-full rounded-md border border-ink/20 p-2 text-ink text-sm" value={product.description || ""} onChange={e => {
                        const p = [...profile.products]; p[idx].description = e.target.value; setProfile({...profile, products: p});
                      }} />
                    </div>
                  </div>
                </div>
              ))}
              {profile.products.length === 0 && <EmptyState title="No products yet" description="Add your first product to generate targeted content." />}
            </div>
          )}

          {tab === "services" && (
            <div className="space-y-4">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-lg font-semibold text-ink">Manage Services</h2>
                <button 
                  onClick={() => setProfile({...profile, services: [...profile.services, { name: "New Service", description: "" }]})}
                  className="bg-primary-700 text-white px-3 py-1.5 rounded text-sm font-medium"
                >
                  + Add Service
                </button>
              </div>
              {profile.services.map((service: any, idx: number) => (
                <div key={idx} className="border border-ink/10 p-4 rounded-md bg-surface relative card-surface">
                  <button 
                    onClick={() => {
                      const newServices = [...profile.services];
                      newServices.splice(idx, 1);
                      setProfile({...profile, services: newServices});
                    }}
                    className="absolute top-4 right-4 text-error text-sm font-medium"
                  >
                    Delete
                  </button>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-2">
                    <div>
                      <label className="block text-xs font-medium text-ink-muted">Service Name</label>
                      <input type="text" className="mt-1 w-full rounded-md border border-ink/20 p-2 text-ink text-sm" value={service.name || ""} onChange={e => {
                        const s = [...profile.services]; s[idx].name = e.target.value; setProfile({...profile, services: s});
                      }} />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-ink-muted">Target Audience</label>
                      <input type="text" className="mt-1 w-full rounded-md border border-ink/20 p-2 text-ink text-sm" value={service.targetAudience || ""} onChange={e => {
                        const s = [...profile.services]; s[idx].targetAudience = e.target.value; setProfile({...profile, services: s});
                      }} />
                    </div>
                    <div className="md:col-span-2">
                      <label className="block text-xs font-medium text-ink-muted">Description</label>
                      <textarea rows={2} className="mt-1 w-full rounded-md border border-ink/20 p-2 text-ink text-sm" value={service.description || ""} onChange={e => {
                        const s = [...profile.services]; s[idx].description = e.target.value; setProfile({...profile, services: s});
                      }} />
                    </div>
                  </div>
                </div>
              ))}
              {profile.services.length === 0 && <EmptyState title="No services yet" description="Add your first service." />}
            </div>
          )}

          {tab === "offers" && (
            <div className="space-y-4">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-lg font-semibold text-ink">Manage Offers</h2>
                <button 
                  onClick={() => setProfile({...profile, offers: [...profile.offers, { name: "New Offer", description: "", value: "" }]})}
                  className="bg-primary-700 text-white px-3 py-1.5 rounded text-sm font-medium"
                >
                  + Add Offer
                </button>
              </div>
              {profile.offers.map((offer: any, idx: number) => (
                <div key={idx} className="border border-ink/10 p-4 rounded-md bg-surface relative card-surface">
                  <button 
                    onClick={() => {
                      const newOffers = [...profile.offers];
                      newOffers.splice(idx, 1);
                      setProfile({...profile, offers: newOffers});
                    }}
                    className="absolute top-4 right-4 text-error text-sm font-medium"
                  >
                    Delete
                  </button>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-2">
                    <div>
                      <label className="block text-xs font-medium text-ink-muted">Offer Name</label>
                      <input type="text" className="mt-1 w-full rounded-md border border-ink/20 p-2 text-ink text-sm" value={offer.name || ""} onChange={e => {
                        const o = [...profile.offers]; o[idx].name = e.target.value; setProfile({...profile, offers: o});
                      }} />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-ink-muted">Value / Discount</label>
                      <input type="text" className="mt-1 w-full rounded-md border border-ink/20 p-2 text-ink text-sm" value={offer.value || ""} onChange={e => {
                        const o = [...profile.offers]; o[idx].value = e.target.value; setProfile({...profile, offers: o});
                      }} />
                    </div>
                    <div className="md:col-span-2">
                      <label className="block text-xs font-medium text-ink-muted">Description</label>
                      <textarea rows={2} className="mt-1 w-full rounded-md border border-ink/20 p-2 text-ink text-sm" value={offer.description || ""} onChange={e => {
                        const o = [...profile.offers]; o[idx].description = e.target.value; setProfile({...profile, offers: o});
                      }} />
                    </div>
                  </div>
                </div>
              ))}
              {profile.offers.length === 0 && <EmptyState title="No offers yet" description="Add an offer or promotion." />}
            </div>
          )}

          {tab === "assets" && (
            <div className="card-surface p-6">
              <h2 className="font-display text-lg font-semibold text-ink mb-4">Brand Assets</h2>
              {(!profile.assets?.logos || profile.assets.logos.length === 0) ? (
                <EmptyState title="No brand assets uploaded" description="Logos and reference images live here once uploaded." />
              ) : (
                <div className="grid gap-4 sm:grid-cols-3">
                  {profile.assets.logos.map((url, i) => (
                    <div key={i} className="border border-ink/10 p-2 rounded flex justify-center bg-white">
                      <img src={url} alt="Logo" className="h-16 object-contain" />
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === "analyzer" && (
            <UnavailableState title="Website / Instagram Analyzer is not enabled" reason="Needs an AI provider for extraction." unlocks="" />
          )}
        </div>
      ) : null}
    </div>
  );
}
