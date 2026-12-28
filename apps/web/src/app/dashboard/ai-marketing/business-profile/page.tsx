"use client";

import { useEffect, useState } from "react";
import { PageHeader, LoadingBlock, ErrorBlock } from "@/components/dashboard/PageShell";
import { BusinessContextPayload } from "@socialapp/core/src/business/business-context.service";

export default function BusinessProfilePage() {
  const [profile, setProfile] = useState<BusinessContextPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      const res = await fetch("/api/business-profile");
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load profile");
      setProfile(data.profile);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const saveProfile = async () => {
    if (!profile) return;
    setSaving(true);
    setError(null);
    setSuccess(false);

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
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, type: 'logo' | 'image' | 'document') => {
    if (!e.target.files || !e.target.files[0]) return;
    const file = e.target.files[0];
    
    setUploading(true);
    setError(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("type", type);

      const res = await fetch("/api/assets/upload", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to upload asset");

      // Reload profile to get the new assets
      await fetchProfile();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  };
  const calculateCompleteness = () => {
    if (!profile) return 0;
    let completed = 0;
    let total = 6;
    if (profile.businessProfile.name && profile.businessProfile.industry) completed++;
    if (profile.brandIdentity.tone) completed++;
    if (profile.audience.targetAudience) completed++;
    if (profile.products && profile.products.length > 0) completed++;
    if (profile.services && profile.services.length > 0) completed++;
    if (profile.assets && profile.assets.logos && profile.assets.logos.length > 0) completed++;
    return Math.round((completed / total) * 100);
  };

  if (loading) return <LoadingBlock label="Loading Business Profile" />;
  if (error && !profile) return <ErrorBlock message={error} onRetry={fetchProfile} />;
  if (!profile) return null;

  const completeness = calculateCompleteness();
  const isEmpty = !profile.businessProfile.name || profile.businessProfile.name === "Unnamed Business";

  return (
    <div className="mx-auto max-w-5xl p-6">
      <PageHeader 
        eyebrow="AI Marketing"
        title="Business Profile Summary"
        description="The central context used by AI generators. To edit this information, visit Brand & Business."
        action={
          <a 
            href="/dashboard/brand"
            className="rounded-lg bg-primary-700 px-4 py-2 text-sm font-semibold text-white hover:bg-primary-900"
          >
            Edit in Brand & Business
          </a>
        }
      />

      {isEmpty && (
        <div className="mb-8 card-surface p-8 text-center bg-accent/5 border-accent/20">
          <h2 className="text-xl font-semibold text-ink">Tell SocialApp about your business</h2>
          <p className="mt-2 text-ink-muted">
            Configure your brand identity and business details in the Brand & Business section to power your AI Marketing.
          </p>
          <a href="/dashboard/brand" className="inline-block mt-4 rounded-lg bg-accent px-5 py-2.5 text-white font-medium hover:bg-accent-dark">
            Go to Brand Brain
          </a>
        </div>
      )}

      <div className="mb-8 card-surface p-5">
        <h3 className="font-semibold text-ink mb-2">Business Context Completeness</h3>
        <div className="flex items-center gap-4">
          <div className="flex-1 h-2 bg-ink/10 rounded-full overflow-hidden">
            <div className="h-full bg-accent transition-all" style={{ width: `${completeness}%` }} />
          </div>
          <span className="text-sm font-medium">{completeness}% Complete</span>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card-surface p-5">
          <h2 className="font-display text-lg font-semibold text-ink">Business Context</h2>
          <dl className="mt-4 divide-y divide-ink/10 text-sm">
            <div className="flex justify-between py-2.5"><dt className="text-ink-muted">Name</dt><dd className="font-medium text-ink">{profile.businessProfile.name || "Not set"}</dd></div>
            <div className="flex justify-between py-2.5"><dt className="text-ink-muted">Industry</dt><dd className="font-medium text-ink">{profile.businessProfile.industry || "Not set"}</dd></div>
            <div className="flex justify-between py-2.5"><dt className="text-ink-muted">Tone</dt><dd className="font-medium text-ink">{profile.brandIdentity.tone || "Not set"}</dd></div>
            <div className="flex justify-between py-2.5"><dt className="text-ink-muted">Audience</dt><dd className="font-medium text-ink">{profile.audience.targetAudience || "Not set"}</dd></div>
          </dl>
          <div className="mt-4 text-right">
             <a href="/dashboard/brand" className="text-sm font-semibold text-primary-700 hover:underline">Edit details →</a>
          </div>
        </section>

        <section className="card-surface p-5">
          <h2 className="font-display text-lg font-semibold text-ink">Assets & Knowledge</h2>
          <dl className="mt-4 divide-y divide-ink/10 text-sm">
            <div className="flex justify-between py-2.5"><dt className="text-ink-muted">Products</dt><dd className="font-medium text-ink">{profile.products?.length || 0} configured</dd></div>
            <div className="flex justify-between py-2.5"><dt className="text-ink-muted">Services</dt><dd className="font-medium text-ink">{profile.services?.length || 0} configured</dd></div>
            <div className="flex justify-between py-2.5"><dt className="text-ink-muted">Offers</dt><dd className="font-medium text-ink">{profile.offers?.length || 0} configured</dd></div>
            <div className="flex justify-between py-2.5"><dt className="text-ink-muted">Brand Logos</dt><dd className="font-medium text-ink">{profile.assets?.logos?.length || 0} uploaded</dd></div>
          </dl>
          <div className="mt-4 text-right">
             <a href="/dashboard/brand" className="text-sm font-semibold text-primary-700 hover:underline">Manage assets →</a>
          </div>
        </section>

        <section className="card-surface p-5 lg:col-span-2">
          <h2 className="font-display text-lg font-semibold text-ink">Social Accounts</h2>
          <p className="mt-1 text-sm text-ink-muted mb-4">Accounts connected for direct publishing and context extraction.</p>
          <div className="flex flex-wrap gap-4">
            {profile.socialPreferences?.platforms?.length > 0 ? (
              profile.socialPreferences.platforms.map(p => (
                <span key={p} className="inline-flex items-center rounded-full border border-success/25 bg-success/10 px-3 py-1 text-xs font-medium text-success capitalize">
                  {p} Connected
                </span>
              ))
            ) : (
              <p className="text-sm text-ink-muted">No accounts connected yet.</p>
            )}
          </div>
          <div className="mt-4 text-left">
             <a href="/dashboard/social" className="text-sm font-semibold text-primary-700 hover:underline">Manage Social Connections →</a>
          </div>
        </section>
      </div>
    </div>
  );
}
