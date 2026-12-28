"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const PLATFORM_OPTIONS = [
  { id: "INSTAGRAM", label: "Instagram", icon: "📸" },
  { id: "FACEBOOK", label: "Facebook", icon: "👥" },
  { id: "TIKTOK", label: "TikTok", icon: "🎵" },
  { id: "LINKEDIN", label: "LinkedIn", icon: "💼" },
  { id: "X", label: "X (Twitter)", icon: "🐦" },
  { id: "PINTEREST", label: "Pinterest", icon: "📌" },
  { id: "GOOGLE_BUSINESS", label: "Google", icon: "🏪" },
];

const TONE_OPTIONS = [
  { id: "friendly", label: "Friendly & Approachable", desc: "Great for lifestyle and community brands." },
  { id: "professional", label: "Professional & Corporate", desc: "Ideal for B2B and consulting." },
  { id: "playful", label: "Playful & Witty", desc: "Fun, engaging, and slightly edgy." },
  { id: "bold", label: "Bold & Direct", desc: "Confident, striking, and action-oriented." },
];

export default function OnboardingPage() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [form, setForm] = useState({
    userEmail: "",
    business: { name: "", website: "", instagramUrl: "", industry: "", location: "", description: "" },
    brand: { tone: "friendly", targetAudience: "", language: "en", ctaStyle: "clear and inviting" },
    platforms: [] as string[],
  });

  function togglePlatform(p: string) {
    setForm((f) => ({
      ...f,
      platforms: f.platforms.includes(p) ? f.platforms.filter((x) => x !== p) : [...f.platforms, p],
    }));
  }

  async function submit() {
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/onboarding", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
      if (!res.ok) throw new Error((await res.json()).error?._errors?.[0] ?? "Something went wrong");
      const data = await res.json();
      router.push(`/dashboard/content?brandId=${data.brandId}&workspaceId=${data.workspaceId}&planId=${data.planId}`);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-surface px-4 py-12 sm:px-6 lg:px-8">
      {/* Background gradients */}
      <div className="fixed inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-accent/5 via-surface to-surface"></div>
      
      <div className="w-full max-w-2xl">
        {/* Progress Bar */}
        <div className="mb-12">
          <div className="flex items-center justify-between text-sm font-medium text-ink-muted">
            <span>Setup your Brand Brain</span>
            <span>Step {step} of 5</span>
          </div>
          <div className="mt-3 flex h-1.5 w-full overflow-hidden rounded-full bg-ink/10">
            <div 
              className="h-full rounded-full bg-accent transition-all duration-500 ease-out" 
              style={{ width: `${(step / 5) * 100}%` }} 
            />
          </div>
        </div>

        {/* Card */}
        <div className="overflow-hidden rounded-3xl border border-ink/10 bg-white/60 p-8 shadow-xl backdrop-blur-xl sm:p-12">
          
          {step === 1 && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
              <h1 className="font-display text-3xl font-semibold tracking-tight text-ink">Tell us about your business</h1>
              <p className="mt-2 text-ink-muted">This helps our AI understand exactly who you are.</p>
              
              <div className="mt-8 space-y-5">
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-ink-muted">Business Name *</label>
                    <input 
                      className="w-full rounded-xl border border-ink/15 bg-white px-4 py-3 text-ink transition-colors focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent" 
                      placeholder="e.g. Bloom & Co."
                      required
                      value={form.business.name} onChange={(e) => setForm((f) => ({ ...f, business: { ...f.business, name: e.target.value } }))} 
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-ink-muted">Industry *</label>
                    <input 
                      className="w-full rounded-xl border border-ink/15 bg-white px-4 py-3 text-ink transition-colors focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent" 
                      placeholder="e.g. Coffee Shop"
                      required
                      value={form.business.industry} onChange={(e) => setForm((f) => ({ ...f, business: { ...f.business, industry: e.target.value } }))} 
                    />
                  </div>
                </div>
                
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-ink-muted">Short Description *</label>
                  <textarea 
                    className="w-full rounded-xl border border-ink/15 bg-white px-4 py-3 text-ink transition-colors focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent" 
                    placeholder="We roast organic, fair-trade coffee and serve the best pastries in town..."
                    rows={3}
                    required
                    value={form.business.description} onChange={(e) => setForm((f) => ({ ...f, business: { ...f.business, description: e.target.value } }))} 
                  />
                </div>
                
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-ink-muted">Website</label>
                    <input 
                      className="w-full rounded-xl border border-ink/15 bg-white px-4 py-3 text-ink transition-colors focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent" 
                      placeholder="https://"
                      value={form.business.website} onChange={(e) => setForm((f) => ({ ...f, business: { ...f.business, website: e.target.value } }))} 
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-ink-muted">Location</label>
                    <input 
                      className="w-full rounded-xl border border-ink/15 bg-white px-4 py-3 text-ink transition-colors focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent" 
                      placeholder="e.g. Austin, TX"
                      value={form.business.location} onChange={(e) => setForm((f) => ({ ...f, business: { ...f.business, location: e.target.value } }))} 
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
              <h1 className="font-display text-3xl font-semibold tracking-tight text-ink">Define your voice</h1>
              <p className="mt-2 text-ink-muted">How should SocialMediaApp sound when writing for you?</p>
              
              <div className="mt-8 space-y-6">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {TONE_OPTIONS.map((tone) => (
                    <button
                      key={tone.id}
                      onClick={() => setForm((f) => ({ ...f, brand: { ...f.brand, tone: tone.id } }))}
                      className={`flex flex-col items-start rounded-2xl border p-5 text-left transition-all ${
                        form.brand.tone === tone.id 
                          ? "border-accent bg-accent/5 ring-1 ring-accent" 
                          : "border-ink/10 bg-white hover:border-ink/30"
                      }`}
                    >
                      <span className={`font-medium ${form.brand.tone === tone.id ? "text-accent" : "text-ink"}`}>
                        {tone.label}
                      </span>
                      <span className="mt-1 text-xs text-ink-muted">{tone.desc}</span>
                    </button>
                  ))}
                </div>
                
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-ink-muted">Target Audience</label>
                  <input 
                    className="w-full rounded-xl border border-ink/15 bg-white px-4 py-3 text-ink transition-colors focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent" 
                    placeholder="e.g. Millennials who love specialty coffee"
                    value={form.brand.targetAudience} onChange={(e) => setForm((f) => ({ ...f, brand: { ...f.brand, targetAudience: e.target.value } }))} 
                  />
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
              <h1 className="font-display text-3xl font-semibold tracking-tight text-ink">Confirm your email</h1>
              <p className="mt-2 text-ink-muted">Where should we send your weekly content calendars?</p>
              
              <div className="mt-8">
                <label className="mb-1.5 block text-sm font-medium text-ink-muted">Work Email *</label>
                <input 
                  className="w-full rounded-xl border border-ink/15 bg-white px-4 py-3 text-ink transition-colors focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent" 
                  placeholder="you@company.com"
                  type="email"
                  required
                  value={form.userEmail} onChange={(e) => setForm((f) => ({ ...f, userEmail: e.target.value }))} 
                />
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
              <h1 className="font-display text-3xl font-semibold tracking-tight text-ink">Where do you post?</h1>
              <p className="mt-2 text-ink-muted">Select the platforms you want to automate.</p>
              
              <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {PLATFORM_OPTIONS.map((p) => (
                  <button 
                    key={p.id} 
                    type="button" 
                    onClick={() => togglePlatform(p.id)}
                    className={`flex flex-col items-center justify-center gap-2 rounded-2xl border p-4 transition-all ${
                      form.platforms.includes(p.id) 
                        ? "border-accent bg-accent/5 ring-1 ring-accent" 
                        : "border-ink/10 bg-white hover:border-ink/30 hover:bg-ink/5"
                    }`}
                  >
                    <span className="text-2xl">{p.icon}</span>
                    <span className={`text-xs font-medium ${form.platforms.includes(p.id) ? "text-accent" : "text-ink-muted"}`}>
                      {p.label}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 5 && (
            <div className="animate-in fade-in slide-in-from-bottom-4 text-center duration-500">
              <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-accent/10">
                <span className="text-4xl">✨</span>
              </div>
              <h1 className="font-display text-3xl font-semibold tracking-tight text-ink">You&apos;re all set!</h1>
              <p className="mt-4 text-ink-muted">
                We&apos;re ready to construct your custom AI Brand Brain and generate your very first month of social media content.
              </p>
              
              {error && (
                <div className="mt-6 rounded-xl bg-red-50 p-4 text-sm text-red-600 border border-red-100">
                  {error}
                </div>
              )}
            </div>
          )}

          {/* Navigation */}
          <div className="mt-12 flex items-center justify-between border-t border-ink/10 pt-6">
            <button 
              disabled={step === 1 || submitting} 
              onClick={() => setStep((s) => s - 1)} 
              className="rounded-xl px-5 py-2.5 text-sm font-medium text-ink-muted transition-colors hover:bg-ink/5 hover:text-ink disabled:opacity-0"
            >
              Back
            </button>
            
            {step < 5 ? (
              <button 
                onClick={() => setStep((s) => s + 1)} 
                className="rounded-xl bg-ink px-8 py-2.5 text-sm font-medium text-surface shadow-sm transition-opacity hover:opacity-90"
              >
                Continue
              </button>
            ) : (
              <button 
                disabled={submitting} 
                onClick={submit} 
                className="rounded-xl bg-accent px-8 py-2.5 text-sm font-medium text-white shadow-sm transition-opacity hover:bg-accent-dark disabled:opacity-50"
              >
                {submitting ? "Building Brain…" : "Generate My Content"}
              </button>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
