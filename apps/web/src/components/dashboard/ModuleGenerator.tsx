"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Stepper } from "@socialapp/design-system";
import { useGenerationJob, type GenerationVariant } from "@/lib/hooks/useGenerationJob";
export interface GeneratorPreset {
  /** Value used in the `?preset=` query string. */
  id: string;
  label: string;
  /** What the preset produces, in the user's terms. */
  summary: string;
  contentType: string;
  platform: string;
  objective: string;
  /** Appended to the request so the provider returns the right structure. */
  instructions: string;
}
type Variant = GenerationVariant;
const STEPS = [
  { id: 1, label: "Preset", desc: "What to produce" },
  { id: 2, label: "Brief", desc: "Goal and constraints" },
  { id: 3, label: "Generate", desc: "Queued provider job" },
  { id: 4, label: "Review", desc: "Keep the best version" },
];
const PLATFORMS = ["INSTAGRAM", "FACEBOOK", "TIKTOK", "LINKEDIN", "X", "PINTEREST", "GOOGLE_BUSINESS"];
function apiMessage(data: unknown, fallback: string): string {
  if (data && typeof data === "object" && "error" in data && typeof data.error === "string") return data.error;
  return fallback;
}
/**
 * Shared generator used by the Video and Structured Content modules.
 *
 * It submits to the same queued generation endpoint as the copy module, so the
 * output is a persisted post with real provider variants — never placeholder text.
 */
export function ModuleGenerator({
  presets,
  initialPreset,
  backHref,
  backLabel,
}: {
  presets: GeneratorPreset[];
  initialPreset?: string;
  backHref: string;
  backLabel: string;
}) {
  const router = useRouter();
  const generation = useGenerationJob();
  const firstPreset = useMemo(
    () => presets.find((preset) => preset.id === initialPreset) ?? presets[0],
    [presets, initialPreset]
  );
  const [presetId, setPresetId] = useState(firstPreset.id);
  const [step, setStep] = useState(initialPreset ? 2 : 1);
  const [form, setForm] = useState({
    platform: firstPreset.platform,
    objective: firstPreset.objective,
    tone: "friendly",
    language: "en",
    specialInstructions: "",
  });
  const [saving, setSaving] = useState(false);
  const [postId, setPostId] = useState<string | null>(null);
  const [variants, setVariants] = useState<Variant[]>([]);
  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const loading = generation.status === "queued" || generation.status === "working";
  const jobId = generation.jobId;
  const failure = generation.status === "failed" ? generation.error : null;
  const preset = presets.find((candidate) => candidate.id === presetId) ?? firstPreset;
  // Keep platform and objective aligned with whichever preset is chosen.
  useEffect(() => {
    setForm((current) => ({ ...current, platform: preset.platform, objective: preset.objective }));
  }, [preset]);
  function choose(id: string) {
    setPresetId(id);
    setStep(2);
  }
  async function generate() {
    setError(null);
    setStep(3);
    setVariants([]);
    const instructions = [preset.instructions, form.specialInstructions.trim()].filter(Boolean).join(" ");
    const completed = await generation.submit("/api/ai/generate", {
      contentType: preset.contentType,
      platform: form.platform,
      objective: form.objective.trim(),
      tone: form.tone,
      language: form.language,
      specialInstructions: instructions.slice(0, 600),
    });
    if (!completed) {
      // Failed (the hook holds the message) or cancelled: back to the brief with input intact.
      setStep(2);
      return;
    }
    const returned = completed.post?.variants ?? [];
    if (!completed.post || returned.length === 0) {
      setError("The writer finished without returning any output. No credits were used. Try again.");
      setStep(2);
      return;
    }
    setPostId(completed.post.id);
    setVariants(returned);
    setSelectedVariantId(returned.find((variant) => variant.isSelected)?.id ?? returned[0].id);
    setStep(4);
  }
  async function saveSelection() {
    if (!postId || !selectedVariantId) return;
    setSaving(true);
    setError(null);
    try {
      const response = await fetch(`/api/posts/${encodeURIComponent(postId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ variantId: selectedVariantId }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(apiMessage(data, "The selected output could not be saved."));
      router.push("/dashboard/content?status=DRAFT");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The selected output could not be saved.");
    } finally {
      setSaving(false);
    }
  }
  const selectClass =
    "w-full min-w-0 rounded-lg border border-ink/15 bg-surface-raised px-4 py-3 text-ink focus:border-primary-700 focus:outline-none focus:ring-1 focus:ring-primary-700";
  const shownError = error ?? failure?.message ?? null;
  return (
    <section className="card-surface min-w-0 overflow-hidden" aria-labelledby="generator-title">
      <h2 id="generator-title" className="sr-only">
        Generation workflow
      </h2>
      <div className="border-b border-ink/10 bg-surface px-4 py-5 sm:px-8">
        <Stepper steps={STEPS} currentStep={step} label="Generation progress" />
      </div>
      <div className="p-5 sm:p-8">
        {shownError && step !== 3 && (
          <div role="alert" className="mb-6 rounded-lg border border-error/25 bg-error/10 p-4 text-sm text-error">
            {shownError}
            {!error && failure?.code === "INSUFFICIENT_CREDITS" && (
              <Link href="/dashboard/billing" className="ml-2 font-semibold text-primary-700 hover:text-primary-900">
                Go to Billing →
              </Link>
            )}
          </div>
        )}
        {step === 1 && (
          <div>
            <h3 className="font-display text-2xl font-semibold text-ink">Choose what to produce</h3>
            <p className="mt-2 text-ink-muted">Each preset sets the content type and the structure the provider is asked for.</p>
            <ul className="mt-7 grid gap-3 sm:grid-cols-2">
              {presets.map((candidate) => (
                <li key={candidate.id}>
                  <button
                    type="button"
                    onClick={() => choose(candidate.id)}
                    className="h-full w-full rounded-xl border border-ink/15 bg-surface-raised p-5 text-left transition-colors hover:border-primary-500 focus-visible:ring-2 focus-visible:ring-primary-500"
                  >
                    <span className="block font-semibold text-ink">{candidate.label}</span>
                    <span className="mt-1.5 block text-sm leading-6 text-ink-muted">{candidate.summary}</span>
                  </button>
                </li>
              ))}
            </ul>
            <div className="mt-8 border-t border-ink/10 pt-5">
              <Link href={backHref} className="text-sm font-medium text-primary-700 hover:text-primary-900">
                ← {backLabel}
              </Link>
            </div>
          </div>
        )}
        {step === 2 && (
          <div>
            <h3 className="font-display text-2xl font-semibold text-ink">{preset.label}</h3>
            <p className="mt-2 text-ink-muted">{preset.summary}</p>
            <div className="mt-7 space-y-6">
              <div>
                <label htmlFor="objective" className="mb-2 block text-sm font-medium text-ink">
                  Objective
                </label>
                <input
                  id="objective"
                  value={form.objective}
                  onChange={(event) => setForm({ ...form, objective: event.target.value })}
                  maxLength={240}
                  aria-invalid={Boolean(failure?.fields?.objective)}
                  className={selectClass}
                />
                {failure?.fields?.objective && <p className="mt-1.5 text-xs text-error">{failure.fields.objective[0]}</p>}
              </div>
              <div className="grid gap-5 sm:grid-cols-3">
                <div className="min-w-0">
                  <label htmlFor="platform" className="mb-2 block text-sm font-medium text-ink">
                    Platform
                  </label>
                  <select
                    id="platform"
                    value={form.platform}
                    onChange={(event) => setForm({ ...form, platform: event.target.value })}
                    className={selectClass}
                  >
                    {PLATFORMS.map((platform) => (
                      <option key={platform} value={platform}>
                        {platform.replaceAll("_", " ")}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="min-w-0">
                  <label htmlFor="tone" className="mb-2 block text-sm font-medium text-ink">
                    Tone
                  </label>
                  <select id="tone" value={form.tone} onChange={(event) => setForm({ ...form, tone: event.target.value })} className={selectClass}>
                    <option value="friendly">Friendly</option>
                    <option value="professional">Professional</option>
                    <option value="playful">Playful</option>
                    <option value="bold">Bold</option>
                    <option value="informative">Informative</option>
                  </select>
                </div>
                <div className="min-w-0">
                  <label htmlFor="language" className="mb-2 block text-sm font-medium text-ink">
                    Language
                  </label>
                  <select
                    id="language"
                    value={form.language}
                    onChange={(event) => setForm({ ...form, language: event.target.value })}
                    className={selectClass}
                  >
                    <option value="en">English</option>
                    <option value="es">Spanish</option>
                    <option value="fr">French</option>
                    <option value="hi">Hindi</option>
                  </select>
                </div>
              </div>
              <div>
                <label htmlFor="instructions" className="mb-2 block text-sm font-medium text-ink">
                  Additional constraints <span className="font-normal text-ink-muted">(optional)</span>
                </label>
                <textarea
                  id="instructions"
                  value={form.specialInstructions}
                  onChange={(event) => setForm({ ...form, specialInstructions: event.target.value })}
                  maxLength={400}
                  rows={4}
                  className={selectClass}
                  placeholder="Keep it under 30 seconds; do not mention pricing."
                />
              </div>
            </div>
            <div className="mt-9 flex flex-col-reverse gap-3 border-t border-ink/10 pt-5 sm:flex-row sm:justify-between">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="rounded-lg px-5 py-3 text-sm font-medium text-ink-muted hover:bg-ink/5 hover:text-ink"
              >
                Change preset
              </button>
              <button
                type="button"
                disabled={loading || form.objective.trim().length < 3}
                onClick={() => void generate()}
                className="rounded-lg bg-accent px-7 py-3 text-sm font-semibold text-white hover:brightness-95 disabled:opacity-50"
              >
                {failure ? "Try again · 1 credit" : "Generate · 1 credit"}
              </button>
            </div>
          </div>
        )}
        {step === 3 && (
          <div className="flex flex-col items-center py-16 text-center" aria-live="polite">
            <div className="relative mb-7 flex h-20 w-20 items-center justify-center" aria-hidden="true">
              <span className="absolute inset-0 animate-pulse rounded-full bg-primary-100" />
              <span className="absolute inset-2 animate-spin rounded-full border-4 border-ink/10 border-t-primary-700" />
              <span className="relative text-2xl">✦</span>
            </div>
            <h3 className="font-display text-2xl font-semibold text-ink">
              {generation.status === "working" ? "Writing…" : "Queued…"}
            </h3>
            <p className="mt-3 max-w-md text-ink-muted">This usually takes under a minute. You can keep this page open.</p>
            {jobId && <p className="mt-6 rounded-full bg-ink/5 px-4 py-1.5 font-mono text-xs text-ink-muted">Reference {jobId}</p>}
          </div>
        )}
        {step === 4 && (
          <div>
            <h3 className="font-display text-2xl font-semibold text-ink">Review provider output</h3>
            <p className="mt-2 text-ink-muted">Pick the version to keep. It is saved as a draft for review.</p>
            <div className="mt-7 space-y-4">
              {variants.map((variant) => {
                const selected = variant.id === selectedVariantId;
                return (
                  <button
                    key={variant.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setSelectedVariantId(variant.id)}
                    className={`w-full rounded-xl border p-5 text-left transition-colors focus-visible:ring-2 focus-visible:ring-primary-500 ${
                      selected ? "border-primary-700 bg-primary-50" : "border-ink/15 bg-surface-raised hover:border-primary-500"
                    }`}
                  >
                    <div className="mb-3 flex items-center justify-between gap-3">
                      <span className="text-xs font-semibold text-primary-700">
                        {variant.platform} · {variant.language.toUpperCase()}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                          selected ? "bg-primary-700 text-white" : "bg-ink/5 text-ink-muted"
                        }`}
                      >
                        {selected ? "Selected" : "Select"}
                      </span>
                    </div>
                    <p className="whitespace-pre-wrap break-words text-sm leading-6 text-ink">{variant.caption || "No output returned."}</p>
                    {variant.hashtags.length > 0 && (
                      <p className="mt-3 break-words text-xs text-ink-muted">{variant.hashtags.map((tag) => `#${tag.replace(/^#/, "")}`).join(" ")}</p>
                    )}
                  </button>
                );
              })}
            </div>
            <div className="mt-9 flex flex-col-reverse gap-3 border-t border-ink/10 pt-5 sm:flex-row sm:justify-between">
              <button
                type="button"
                onClick={() => {
                  generation.reset();
                  setStep(2);
                }}
                className="rounded-lg px-5 py-3 text-sm font-medium text-ink-muted hover:bg-ink/5 hover:text-ink"
              >
                Change brief
              </button>
              <button
                type="button"
                disabled={!selectedVariantId || saving}
                onClick={() => void saveSelection()}
                className="rounded-lg bg-primary-700 px-7 py-3 text-sm font-semibold text-white hover:bg-primary-900 disabled:opacity-50"
              >
                {saving ? "Saving…" : "Save as draft"}
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
