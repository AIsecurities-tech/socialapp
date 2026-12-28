"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Stepper } from "@socialapp/design-system";
import { GenerationReadiness } from "@/components/dashboard/GenerationReadiness";
import { useGenerationJob, type GenerationVariant } from "@/lib/hooks/useGenerationJob";

const PROGRESS_STEPS = [
  { id: 1, label: "Queued" },
  { id: 2, label: "Writing" },
  { id: 3, label: "Done" },
];

/**
 * Presets reached from the Create nav group. They only seed the form — every
 * field stays editable, and `?type=` / `?platform=` still work as before.
 */
const PRESETS: Record<string, { contentType: string; platform: string; objective: string; instructions: string }> = {
  caption: {
    contentType: "PROMOTIONAL",
    platform: "INSTAGRAM",
    objective: "A polished caption for our next post",
    instructions: "Return one caption plus a short list of relevant hashtags.",
  },
  "social-post": {
    contentType: "PROMOTIONAL",
    platform: "INSTAGRAM",
    objective: "A complete social post for our audience",
    instructions: "Return the post copy, then hashtags, then a one-line call to action.",
  },
  "content-ideas": {
    contentType: "EDUCATIONAL",
    platform: "INSTAGRAM",
    objective: "Fresh content ideas we have not used yet",
    instructions: "Return 10 distinct post ideas. For each: the hook, the format, and why it fits the audience.",
  },
  "reel-script": {
    contentType: "REEL",
    platform: "INSTAGRAM",
    objective: "A viral Reel script with a strong hook",
    instructions: "Return a structured script with a 3-second hook, the main body/scenes, and a call to action. Include suggested visual cues or text-on-screen.",
  },
};

const PLATFORMS = [
  { value: "INSTAGRAM", label: "Instagram" },
  { value: "FACEBOOK", label: "Facebook" },
  { value: "LINKEDIN", label: "LinkedIn" },
  { value: "X", label: "X" },
];
const CONTENT_TYPES = [
  { value: "PROMOTIONAL", label: "Promotion" },
  { value: "EDUCATIONAL", label: "Tips and education" },
  { value: "ANNOUNCEMENT", label: "Announcement" },
  { value: "PRODUCT", label: "Product" },
  { value: "SERVICE", label: "Service" },
  { value: "REEL", label: "Reel script" },
];
const TONES = [
  { value: "friendly", label: "Friendly" },
  { value: "professional", label: "Professional" },
  { value: "playful", label: "Playful" },
  { value: "bold", label: "Bold" },
];
// The prompt builder passes the code straight to the model; these are the ones this form has always offered.
const LANGUAGES = [
  { value: "en", label: "English" },
  { value: "es", label: "Spanish" },
  { value: "fr", label: "French" },
];

/**
 * Credits one caption request costs. There is no shared config for this yet: the value
 * mirrors `assertSufficientCredits(..., 1)` in `api/ai/generate/route.ts` and
 * `creditsRequired = 1` in `ai-generation.worker.ts`. Change all three together.
 */
const CAPTION_CREDIT_COST = 1;
const creditLabel = (n: number) => `${n} ${n === 1 ? "credit" : "credits"}`;

// Mirrors GenerateSchema limits in api/ai/generate/route.ts so errors show before a request is sent.
const OBJECTIVE_MIN = 3;
const OBJECTIVE_MAX = 240;
const INSTRUCTIONS_MAX = 600;

type FieldErrors = Partial<Record<keyof FormState, string>>;

const FIELD_IDS: Record<keyof FormState, string> = {
  objective: "objective",
  platform: "platform",
  contentType: "content-type",
  tone: "tone",
  language: "language",
  specialInstructions: "instructions",
};

function validateBrief(form: FormState): FieldErrors {
  const errors: FieldErrors = {};
  const objective = form.objective.trim();
  if (!objective) errors.objective = "Tell us what you want to promote.";
  else if (objective.length < OBJECTIVE_MIN) errors.objective = `Use at least ${OBJECTIVE_MIN} characters.`;
  else if (objective.length > OBJECTIVE_MAX) errors.objective = `Keep it under ${OBJECTIVE_MAX} characters.`;
  if (!form.platform) errors.platform = "Choose where you'll post it.";
  if (!form.contentType) errors.contentType = "Choose a type of post.";
  const tone = form.tone.trim();
  if (tone.length < 2 || tone.length > 80) errors.tone = "Choose a tone.";
  if (form.specialInstructions.trim().length > INSTRUCTIONS_MAX) {
    errors.specialInstructions = `Keep extra notes under ${INSTRUCTIONS_MAX} characters.`;
  }
  return errors;
}

const fieldClass =
  "w-full min-w-0 rounded-lg border border-ink/15 bg-surface-raised px-4 py-3 text-ink focus:border-primary-700 focus:outline-none focus:ring-1 focus:ring-primary-700 aria-[invalid=true]:border-error";

type FormState = {
  contentType: string;
  platform: string;
  objective: string;
  tone: string;
  language: string;
  specialInstructions: string;
};

export default function CreatePostPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const generation = useGenerationJob();
  const [reviewing, setReviewing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [variants, setVariants] = useState<GenerationVariant[]>([]);
  const [postId, setPostId] = useState<string | null>(null);
  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  const [clientErrors, setClientErrors] = useState<FieldErrors>({});
  const [editedSinceSubmit, setEditedSinceSubmit] = useState<Set<string>>(() => new Set());
  const [qualityCheck, setQualityCheck] = useState<{ score: number; feedback: string; checklist: { label: string; passed: boolean }[] } | null>(null);
  const [checkingQuality, setCheckingQuality] = useState(false);
  // Local edits per variant. The posts API only stores which option is selected, not edited text.
  const [edits, setEdits] = useState<Record<string, string>>({});
  const [copied, setCopied] = useState(false);
  // Job id we stopped following after Cancel; the server job keeps running.
  const [detached, setDetached] = useState<{ jobId: string | null } | null>(null);
  const [form, setForm] = useState<FormState>(() => {
    const preset = PRESETS[searchParams.get("preset") ?? ""];
    return {
      contentType: searchParams.get("type") || preset?.contentType || "PROMOTIONAL",
      platform: searchParams.get("platform") || preset?.platform || "INSTAGRAM",
      objective: preset?.objective || "",
      tone: "friendly",
      language: "en",
      specialInstructions: preset?.instructions ?? "",
    };
  });

  const { status, jobId } = generation;
  const working = status === "queued" || status === "working";
  // Client checks first; server (Zod 400) field errors fill in anything the client missed.
  const serverFieldErrors = generation.error?.fields ?? {};
  const fieldErrors: Record<string, string[] | undefined> = {};
  for (const [key, messages] of Object.entries(serverFieldErrors)) {
    if (!editedSinceSubmit.has(key)) fieldErrors[key] = messages;
  }
  for (const [key, message] of Object.entries(clientErrors)) {
    if (message) fieldErrors[key] = [message];
  }
  const update = (patch: Partial<FormState>) => {
    setForm((current) => ({ ...current, ...patch }));
    // Editing a field clears its error so the user isn't told off for text they already fixed.
    setEditedSinceSubmit((current) => new Set(Array.from(current).concat(Object.keys(patch))));
    setClientErrors((current) => {
      const next = { ...current };
      for (const key of Object.keys(patch) as (keyof FormState)[]) delete next[key];
      return next;
    });
  };

  function handleSubmit() {
    const errors = validateBrief(form);
    setClientErrors(errors);
    setEditedSinceSubmit(new Set());
    const firstInvalid = (Object.keys(errors) as (keyof FormState)[])[0];
    if (firstInvalid) {
      // Form values stay as typed; only focus moves to the first problem.
      document.getElementById(FIELD_IDS[firstInvalid])?.focus();
      return;
    }
    void handleGenerate();
  }

  async function handleGenerate() {
    setLocalError(null);
    setQualityCheck(null);
    setDetached(null);
    setEdits({});
    setCopied(false);
    const result = await generation.submit("/api/ai/generate", {
      ...form,
      objective: form.objective.trim(),
      specialInstructions: form.specialInstructions.trim() || undefined,
    });
    if (!result) return;
    const returned = result.post?.variants ?? [];
    if (!result.post || returned.length === 0) {
      setLocalError("The writer finished but sent back no caption. Check Content in a moment, or try again.");
      return;
    }
    setPostId(result.post.id);
    setVariants(returned);
    setSelectedVariantId(returned.find((variant) => variant.isSelected)?.id ?? returned[0].id);
    setReviewing(true);
  }

  function backToBrief() {
    setReviewing(false);
    setLocalError(null);
    setEdits({});
    setCopied(false);
    generation.reset();
  }

  function cancelFollowing() {
    // The hook only stops polling; the job itself keeps running on the server.
    setDetached({ jobId });
    generation.cancel();
  }

  const captionText = (variant: GenerationVariant) => edits[variant.id] ?? variant.caption ?? "";
  const selectedVariant = variants.find((variant) => variant.id === selectedVariantId) ?? null;
  const selectedEdited = selectedVariant ? edits[selectedVariant.id] !== undefined && edits[selectedVariant.id] !== (selectedVariant.caption ?? "") : false;

  async function copySelected() {
    if (!selectedVariant) return;
    const hashtags = selectedVariant.hashtags.map((tag) => `#${tag.replace(/^#/, "")}`).join(" ");
    const text = [captionText(selectedVariant), hashtags].filter(Boolean).join("\n\n");
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      setLocalError("Copying isn't available in this browser. Select the text and copy it instead.");
    }
  }

  async function saveSelection() {
    if (!postId || !selectedVariantId) return;
    setSaving(true);
    setLocalError(null);
    try {
      const response = await fetch(`/api/posts/${encodeURIComponent(postId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ variantId: selectedVariantId }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(apiMessage(data, "We couldn't save your choice. Try again."));
      router.push("/dashboard/content?status=REVIEW");
    } catch (caught) {
      setLocalError(caught instanceof Error ? caught.message : "We couldn't save your choice. Try again.");
    } finally {
      setSaving(false);
    }
  }

  async function handleQualityCheck() {
    const variant = variants.find((v) => v.id === selectedVariantId);
    const content = variant ? captionText(variant).trim() : "";
    if (!content) return;
    setCheckingQuality(true);
    try {
      const response = await fetch("/api/ai/quality", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content }),
      });
      const data = await response.json().catch(() => ({}));
      if (data.result) setQualityCheck(data.result);
    } catch {
      setLocalError("The quality check isn't available right now.");
    } finally {
      setCheckingQuality(false);
    }
  }

  const failure = status === "failed" ? generation.error : null;
  const showForm = !reviewing && !working;
  // One always-mounted live region so screen readers hear every state change.
  const announcement =
    status === "queued"
      ? "Waiting in line…"
      : status === "working"
        ? "Writing your caption…"
        : reviewing
            ? `Your caption is ready. ${variants.length} ${variants.length === 1 ? "option" : "options"} to review.`
            : detached
              ? "Stopped following. Your caption keeps generating and will appear in Content."
              : "";

  return (
    <div className="mx-auto w-full min-w-0 max-w-3xl px-1 py-2 sm:px-4 sm:py-8">
      <header className="mb-6">
        <Link href="/dashboard/content" className="mb-2 inline-flex text-sm font-medium text-primary-700 hover:text-primary-900">← Back to content</Link>
        <h1 className="font-display text-3xl font-semibold tracking-tight text-ink">Write captions</h1>
        <p className="mt-2 text-ink-muted">Tell us what to promote. We&apos;ll write captions in your brand&apos;s voice for you to review.</p>
      </header>
      <GenerationReadiness operation="TEXT_GENERATION" />
      <p className="sr-only" role="status" aria-live="polite" aria-atomic="true">{announcement}</p>

      {detached && showForm && !failure && (
        <div className="mb-6 rounded-lg border border-ink/15 bg-surface-raised p-4">
          <p className="font-semibold text-ink">You stopped following this request</p>
          <p className="mt-1 text-sm text-ink-muted">
            It keeps running on our side and the caption will appear in Content when it&apos;s done. Starting a new one costs another credit.
          </p>
          <Link href="/dashboard/content?status=REVIEW" className="mt-3 inline-flex text-sm font-semibold text-primary-700 hover:text-primary-900">Open Content to review →</Link>
          {detached.jobId && <p className="mt-2 text-xs text-ink-muted">Reference {detached.jobId}</p>}
        </div>
      )}

      {failure && showForm && (
        <div role="alert" className="mb-6 rounded-lg border border-error/25 bg-error/10 p-4">
          <p className="font-semibold text-error">We couldn&apos;t write your captions</p>
          <p className="mt-1 text-sm text-ink">{failure.message}</p>
          {failure.code === "INSUFFICIENT_CREDITS" && (
            <Link href="/dashboard/billing" className="mt-3 inline-flex text-sm font-semibold text-primary-700 hover:text-primary-900">Go to Billing →</Link>
          )}
          <p className="mt-2 text-xs text-ink-muted">Your brief is still below. Change anything you like, then try again.</p>
        </div>
      )}
      {localError && (
        <div role="alert" className="mb-6 rounded-lg border border-error/25 bg-error/10 p-4 text-sm text-error">{localError}</div>
      )}

      {showForm && (
        <form
          className="card-surface p-5 sm:p-8"
          aria-labelledby="brief-title"
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            handleSubmit();
          }}
        >
          <h2 id="brief-title" className="font-display text-xl font-semibold text-ink">Your brief</h2>
          <div className="mt-6 space-y-6">
            <div>
              <label htmlFor="objective" className="mb-2 block text-sm font-medium text-ink">
                What do you want to promote? <span className="font-normal text-ink-muted">(required)</span>
              </label>
              <textarea
                id="objective"
                value={form.objective}
                onChange={(event) => update({ objective: event.target.value })}
                maxLength={OBJECTIVE_MAX}
                rows={3}
                aria-required="true"
                aria-invalid={Boolean(fieldErrors.objective)}
                aria-describedby={fieldErrors.objective ? "objective-error objective-help" : "objective-help"}
                className={fieldClass}
                placeholder="Our new weekend brunch menu, starting this Saturday"
              />
              {fieldErrors.objective && (
                <p id="objective-error" className="mt-1.5 text-xs font-medium text-error">{fieldErrors.objective[0]}</p>
              )}
              <p id="objective-help" className="mt-1.5 flex justify-between gap-3 text-xs text-ink-muted">
                <span>A sentence or two is enough. Mention the offer, product or event.</span>
                <span aria-hidden="true">{form.objective.length}/{OBJECTIVE_MAX}</span>
              </p>
            </div>
            <div className="grid gap-5 sm:grid-cols-2">
              <SelectField id="platform" label="Where will you post it?" value={form.platform} options={PLATFORMS} error={fieldErrors.platform?.[0]} onChange={(platform) => update({ platform })} />
              <SelectField id="content-type" label="Type of post" value={form.contentType} options={CONTENT_TYPES} error={fieldErrors.contentType?.[0]} onChange={(contentType) => update({ contentType })} />
              <SelectField id="tone" label="Tone" value={form.tone} options={TONES} error={fieldErrors.tone?.[0]} onChange={(tone) => update({ tone })} />
              <SelectField id="language" label="Language" value={form.language} options={LANGUAGES} error={fieldErrors.language?.[0]} onChange={(language) => update({ language })} />
            </div>
            <div>
              <label htmlFor="instructions" className="mb-2 block text-sm font-medium text-ink">
                Anything else? <span className="font-normal text-ink-muted">(optional)</span>
              </label>
              <textarea
                id="instructions"
                value={form.specialInstructions}
                onChange={(event) => update({ specialInstructions: event.target.value })}
                maxLength={INSTRUCTIONS_MAX}
                rows={3}
                aria-invalid={Boolean(fieldErrors.specialInstructions)}
                aria-describedby={fieldErrors.specialInstructions ? "instructions-error" : undefined}
                className={fieldClass}
                placeholder="Mention free parking. Don't mention prices."
              />
              {fieldErrors.specialInstructions && <p id="instructions-error" className="mt-1.5 text-xs text-error">{fieldErrors.specialInstructions[0]}</p>}
            </div>
          </div>
          <div className="mt-8 flex flex-col gap-3 border-t border-ink/10 pt-5 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-ink-muted">Your saved brand voice is applied automatically.</p>
            <button
              type="submit"
              className="rounded-lg bg-accent px-7 py-3 text-sm font-semibold text-white hover:brightness-95"
            >
              {failure ? "Try again" : "Generate"} · {creditLabel(CAPTION_CREDIT_COST)}
            </button>
          </div>
        </form>
      )}

      {working && (
        <section className="card-surface p-5 sm:p-8" aria-labelledby="progress-title">
          <h2 id="progress-title" className="sr-only">Generation progress</h2>
          <Stepper steps={PROGRESS_STEPS} currentStep={status === "queued" ? 1 : 2} label="Caption progress" />
          <div className="mt-8 text-center">
            <p className="font-display text-xl font-semibold text-ink">
              {status === "queued" ? "Waiting in line…" : "Writing your caption…"}
            </p>
            <p className="mt-2 text-sm text-ink-muted">
              {status === "queued"
                ? "Your request is queued and starts as soon as a writer is free."
                : "This usually takes under a minute. Keep this page open to review it here."}
            </p>
            {jobId && <p className="mt-4 break-all text-xs text-ink-muted">Reference {jobId}</p>}
            <button
              type="button"
              onClick={cancelFollowing}
              className="mt-6 rounded-lg border border-ink/15 px-5 py-2.5 text-sm font-medium text-ink hover:bg-ink/5"
            >
              Cancel
            </button>
            <p className="mt-2 text-xs text-ink-muted">Cancel stops waiting here. The request keeps running and the caption will appear in Content.</p>
          </div>
        </section>
      )}

      {reviewing && (
        <section className="card-surface p-5 sm:p-8" aria-labelledby="review-title">
          <Stepper steps={PROGRESS_STEPS} currentStep={4} label="Caption progress" />
          <h2 id="review-title" className="mt-8 font-display text-xl font-semibold text-ink">Your caption is ready</h2>
          <p className="mt-1 text-sm text-ink-muted">
            Nothing is posted yet. It&apos;s waiting for review in Content.{" "}
            {variants.length > 1 ? "Pick the option you like, then edit it below." : "Edit it below if you like."}
          </p>
          <div className="mt-6 space-y-4">
            {variants.map((variant, index) => {
              const selected = variant.id === selectedVariantId;
              return (
                <button
                  key={variant.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setSelectedVariantId(variant.id)}
                  className={`w-full min-w-0 rounded-xl border p-5 text-left transition-colors focus-visible:ring-2 focus-visible:ring-primary-500 ${selected ? "border-primary-700 bg-primary-50" : "border-ink/15 bg-surface-raised hover:border-primary-500"}`}
                >
                  <div className="mb-3 flex items-center justify-between gap-3">
                    <span className="text-xs font-semibold text-primary-700">Option {index + 1}</span>
                    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${selected ? "bg-primary-700 text-white" : "bg-ink/5 text-ink-muted"}`}>{selected ? "Selected" : "Select"}</span>
                  </div>
                  <p className="whitespace-pre-wrap break-words text-sm leading-6 text-ink">{captionText(variant) || "No text returned."}</p>
                  {variant.hashtags.length > 0 && (
                    <p className="mt-3 break-words text-xs text-ink-muted">{variant.hashtags.map((tag) => `#${tag.replace(/^#/, "")}`).join(" ")}</p>
                  )}
                </button>
              );
            })}
          </div>
          {selectedVariant && (
            <div className="mt-6">
              <label htmlFor="caption-edit" className="mb-2 block text-sm font-medium text-ink">Edit your caption</label>
              <textarea
                id="caption-edit"
                value={captionText(selectedVariant)}
                onChange={(event) => {
                  const text = event.target.value;
                  setEdits((current) => ({ ...current, [selectedVariant.id]: text }));
                  setCopied(false);
                  setQualityCheck(null);
                }}
                rows={6}
                aria-describedby="caption-edit-help"
                className={fieldClass}
              />
              <div id="caption-edit-help" className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
                <span>
                  {selectedEdited
                    ? "Edits stay on this page. Saving keeps the original option, so copy your edited text before you leave."
                    : "Change anything you like before you copy or save."}
                </span>
                <button type="button" onClick={() => void copySelected()} className="rounded-md px-2 py-1 font-semibold text-primary-700 hover:bg-primary-50">
                  {copied ? "Copied" : "Copy caption"}
                </button>
              </div>
            </div>
          )}
          {qualityCheck && (
            <div className="mt-4 rounded-xl border border-primary-100 bg-primary-50 p-5">
              <div className="mb-3 flex items-center gap-3">
                <span className="text-2xl font-bold text-primary-700">{qualityCheck.score}/100</span>
                <p className="text-sm font-medium text-primary-900">{qualityCheck.feedback}</p>
              </div>
              <ul className="space-y-2">
                {qualityCheck.checklist.map((item, i) => (
                  <li key={i} className="flex items-center gap-2 text-sm text-primary-800">
                    <span aria-hidden="true">{item.passed ? "✓" : "✗"}</span>
                    <span className="sr-only">{item.passed ? "Passed:" : "Needs work:"}</span> {item.label}
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div className="mt-8 flex flex-col-reverse gap-3 border-t border-ink/10 pt-5 sm:flex-row sm:justify-between">
            <div className="flex flex-wrap gap-3">
              <button type="button" onClick={backToBrief} className="rounded-lg px-5 py-3 text-sm font-medium text-ink-muted hover:bg-ink/5 hover:text-ink">Change brief</button>
              <button type="button" disabled={!selectedVariantId || checkingQuality} onClick={() => void handleQualityCheck()} className="rounded-lg border border-primary-500 bg-primary-50 px-5 py-3 text-sm font-medium text-primary-900 hover:bg-primary-100 disabled:opacity-50">
                {checkingQuality ? "Checking…" : "Check quality"}
              </button>
            </div>
            <button type="button" disabled={!selectedVariantId || saving} onClick={() => void saveSelection()} className="rounded-lg bg-primary-700 px-7 py-3 text-sm font-semibold text-white hover:bg-primary-900 disabled:opacity-50">
              {saving ? "Saving…" : "Save choice and review in Content"}
            </button>
          </div>
        </section>
      )}
    </div>
  );
}

function SelectField({
  id,
  label,
  value,
  options,
  error,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  options: { value: string; label: string }[];
  error?: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="mb-2 block text-sm font-medium text-ink">{label}</label>
      <select id={id} value={value} onChange={(event) => onChange(event.target.value)} aria-invalid={Boolean(error)} aria-describedby={error ? `${id}-error` : undefined} className={fieldClass}>
        {options.some((option) => option.value === value) ? null : <option value={value}>{value}</option>}
        {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
      {error && <p id={`${id}-error`} className="mt-1.5 text-xs text-error">{error}</p>}
    </div>
  );
}

function apiMessage(data: unknown, fallback: string): string {
  if (data && typeof data === "object" && "error" in data && typeof data.error === "string") return data.error;
  return fallback;
}
