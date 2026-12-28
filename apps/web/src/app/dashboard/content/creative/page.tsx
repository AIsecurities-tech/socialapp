"use client";
import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Stepper } from "@socialapp/design-system";
import { useGenerationJob, type GenerationMedia } from "@/lib/hooks/useGenerationJob";

const TEMPLATES = [
  { id: "product", name: "Product showcase", desc: "Clean light with your product in focus", icon: "◼" },
  { id: "lifestyle", name: "Lifestyle scene", desc: "A natural setting that shows it in use", icon: "◒" },
  { id: "abstract", name: "Abstract brand", desc: "Simple shapes in your brand style", icon: "◆" },
  { id: "infographic", name: "Editorial graphic", desc: "Clear layout for information", icon: "▤" },
] as const;
const RATIOS = [
  { id: "1:1", name: "Square", desc: "Feed post" },
  { id: "4:5", name: "Portrait", desc: "Feed portrait" },
  { id: "9:16", name: "Vertical", desc: "Stories and reels" },
  { id: "16:9", name: "Landscape", desc: "LinkedIn and X" },
] as const;
const PROGRESS_STEPS = [
  { id: 1, label: "Queued" },
  { id: 2, label: "Creating" },
  { id: 3, label: "Done" },
];
type TemplateId = (typeof TEMPLATES)[number]["id"];
type RatioId = (typeof RATIOS)[number]["id"];
type Availability = { state: "checking" } | { state: "ready" } | { state: "unavailable"; reason: string; code?: string };
type ImageForm = { template: TemplateId; ratio: RatioId; prompt: string; useMyBrand: boolean };
type FieldErrors = Partial<Record<"prompt" | "template" | "ratio", string>>;

/**
 * Credits one image request costs. There is no shared config for this yet: the value
 * mirrors `assertSufficientCredits(..., 5)` in `api/ai/images/generate/route.ts` and
 * `creditsRequired = 5` in `image-generation.worker.ts`. Change all three together.
 */
const IMAGE_CREDIT_COST = 5;
const creditLabel = (n: number) => `${n} ${n === 1 ? "credit" : "credits"}`;

// Mirrors ImageSchema in api/ai/images/generate/route.ts so errors show before a request is sent.
const PROMPT_MIN = 8;
const PROMPT_MAX = 1200;

const FIELD_IDS: Record<keyof FieldErrors, string> = {
  prompt: "image-prompt",
  template: "image-template",
  ratio: "image-ratio",
};

function validateImageBrief(form: ImageForm): FieldErrors {
  const errors: FieldErrors = {};
  const prompt = form.prompt.trim();
  if (!prompt) errors.prompt = "Describe the image you want.";
  else if (prompt.length < PROMPT_MIN) errors.prompt = `Describe the image in at least ${PROMPT_MIN} characters.`;
  else if (prompt.length > PROMPT_MAX) errors.prompt = `Keep the description under ${PROMPT_MAX} characters.`;
  if (!TEMPLATES.some((template) => template.id === form.template)) errors.template = "Choose a style.";
  if (!RATIOS.some((ratio) => ratio.id === form.ratio)) errors.ratio = "Choose a shape.";
  return errors;
}

/**
 * Only show a preview for a URL the browser can actually load as an image.
 * The job-status API returns `post.media[].url` as stored by the image worker.
 */
function previewableUrl(url: unknown): string | null {
  if (typeof url !== "string") return null;
  const value = url.trim();
  if (!value) return null;
  if (/^data:image\//i.test(value)) return value;
  if (value.startsWith("/") && !value.startsWith("//")) return value;
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" || parsed.protocol === "http:" ? value : null;
  } catch {
    return null;
  }
}

const ALT_MAX = 150;
function altFromPrompt(prompt: string): string {
  const text = prompt.trim().replace(/\s+/g, " ");
  const short = text.length > ALT_MAX ? `${text.slice(0, ALT_MAX - 1).trimEnd()}…` : text;
  return short ? `Generated image: ${short}` : "Generated image";
}

type GeneratedImage = { media: GenerationMedia; url: string; prompt: string; ratio: RatioId; template: TemplateId };

const fieldClass =
  "w-full min-w-0 rounded-lg border border-ink/15 bg-surface-raised px-4 py-3 text-ink focus:border-primary-700 focus:outline-none focus:ring-1 focus:ring-primary-700 aria-[invalid=true]:border-error";

export default function CreativeStudioPage() {
  const generation = useGenerationJob();
  const [availability, setAvailability] = useState<Availability>({ state: "checking" });
  const [media, setMedia] = useState<GeneratedImage | null>(null);
  // Job id we stopped following after Cancel; the server job keeps running.
  const [detached, setDetached] = useState<{ jobId: string | null } | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  const [clientErrors, setClientErrors] = useState<FieldErrors>({});
  const [editedSinceSubmit, setEditedSinceSubmit] = useState<Set<string>>(() => new Set());
  const [form, setForm] = useState<ImageForm>({
    template: "product",
    ratio: "1:1",
    prompt: "",
    useMyBrand: true,
  });

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const response = await fetch("/api/ai/readiness", { cache: "no-store" });
        if (!response.ok) throw new Error("unavailable");
        const payload = (await response.json()) as { readiness?: Array<{ operation: string; ready: boolean; reason: string | null }> };
        const entry = payload.readiness?.find((candidate) => candidate.operation === "IMAGE_GENERATION");
        if (!active) return;
        if (entry && !entry.ready) {
          setAvailability({ state: "unavailable", reason: "No image provider is connected for your plan yet.", code: "PROVIDER_NOT_CONFIGURED" });
        } else {
          setAvailability({ state: "ready" });
        }
      } catch {
        // Readiness is advisory; if the check itself fails, let the server decide on submit.
        if (active) setAvailability({ state: "ready" });
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const { status, jobId } = generation;
  const working = status === "queued" || status === "working";
  const failure = status === "failed" ? generation.error : null;
  // Client checks first; server (Zod 400) field errors fill in anything the client missed.
  const fieldErrors: Record<string, string | undefined> = {};
  for (const [key, messages] of Object.entries(failure?.fields ?? {})) {
    if (!editedSinceSubmit.has(key) && messages?.[0]) fieldErrors[key] = messages[0];
  }
  for (const [key, message] of Object.entries(clientErrors)) {
    if (message) fieldErrors[key] = message;
  }
  const update = (patch: Partial<ImageForm>) => {
    setForm((current) => ({ ...current, ...patch }));
    // Editing a field clears its error so the user isn't told off for text they already fixed.
    setEditedSinceSubmit((current) => new Set(Array.from(current).concat(Object.keys(patch))));
    setClientErrors((current) => {
      const next = { ...current };
      for (const key of Object.keys(patch)) delete next[key as keyof FieldErrors];
      return next;
    });
  };

  function handleSubmit() {
    const errors = validateImageBrief(form);
    setClientErrors(errors);
    setEditedSinceSubmit(new Set());
    const firstInvalid = (Object.keys(errors) as (keyof FieldErrors)[])[0];
    if (firstInvalid) {
      // Form values stay as typed; only focus moves to the first problem.
      document.getElementById(FIELD_IDS[firstInvalid])?.focus();
      return;
    }
    void handleGenerate();
  }

  const templateName = TEMPLATES.find((template) => template.id === form.template)?.name;

  // A disabled feature is a workspace setting, not a one-off failure: replace the form.
  useEffect(() => {
    if (failure?.code === "FEATURE_DISABLED") {
      setAvailability({ state: "unavailable", reason: failure.message, code: failure.code });
    }
  }, [failure]);

  async function handleGenerate() {
    setLocalError(null);
    setMedia(null);
    setDetached(null);
    const submitted = { ...form, prompt: form.prompt.trim() };
    const result = await generation.submit("/api/ai/images/generate", submitted);
    if (!result) return;
    // The worker attaches one image to the post; take the newest one with a loadable URL.
    const candidates = [...(result.post?.media ?? [])].reverse();
    const generated = candidates.find((item) => previewableUrl(item.url));
    const url = generated ? previewableUrl(generated.url) : null;
    if (!generated || !url) {
      setLocalError("The image finished but no file came back that we can show. Check Content in a moment, or try again.");
      return;
    }
    setMedia({ media: generated, url, prompt: submitted.prompt, ratio: submitted.ratio, template: submitted.template });
  }

  function startNew() {
    generation.reset();
    setMedia(null);
    setLocalError(null);
    setDetached(null);
  }

  function cancelFollowing() {
    // The hook only stops polling; the job itself keeps running on the server.
    setDetached({ jobId });
    generation.cancel();
  }

  const showResult = Boolean(media) && status === "completed";
  const showForm = !working && !showResult;
  // One always-mounted live region so screen readers hear every state change.
  const announcement =
    status === "queued"
      ? "Waiting in line…"
      : status === "working"
        ? "Creating your image…"
        : showResult
          ? "Your image is ready to review."
          : detached
            ? "Stopped following. Your image keeps generating and will appear in Content."
            : "";
  const resultTemplateName = media ? TEMPLATES.find((template) => template.id === media.template)?.name : undefined;

  return (
    <div className="mx-auto w-full min-w-0 max-w-5xl">
      <header className="mb-6">
        <Link href="/dashboard/content" className="mb-2 inline-flex text-sm font-medium text-primary-700 hover:text-primary-900">← Back to content</Link>
        <h1 className="font-display text-3xl font-semibold tracking-tight text-ink">Create an image</h1>
        <p className="mt-2 text-ink-muted">Describe the picture you want. We&apos;ll create it in your brand&apos;s style for you to review.</p>
      </header>
      <p className="sr-only" role="status" aria-live="polite" aria-atomic="true">{announcement}</p>

      {availability.state === "unavailable" && (
        <section role="status" className="card-surface p-5 sm:p-8" aria-labelledby="unavailable-title">
          <h2 id="unavailable-title" className="font-display text-xl font-semibold text-ink">Image creation isn&apos;t available yet</h2>
          <p className="mt-2 text-ink-muted">{availability.reason}</p>
          <p className="mt-2 text-sm text-ink-muted">
            {availability.code === "FEATURE_DISABLED"
              ? "Ask your workspace admin to turn on image generation. No credits were used."
              : "Ask your admin to connect an image provider. No credits are used until it works."}
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/dashboard/content/create" className="rounded-lg bg-primary-700 px-5 py-3 text-sm font-semibold text-white hover:bg-primary-900">Write captions instead</Link>
            <Link href="/dashboard/content" className="rounded-lg border border-ink/15 px-5 py-3 text-sm font-medium text-ink hover:bg-ink/5">Back to content</Link>
          </div>
        </section>
      )}

      {availability.state !== "unavailable" && (
        <>
          {detached && showForm && !failure && (
            <div className="mb-6 rounded-lg border border-ink/15 bg-surface-raised p-4">
              <p className="font-semibold text-ink">You stopped following this request</p>
              <p className="mt-1 text-sm text-ink-muted">
                It keeps running on our side and the image will appear in Content when it&apos;s done. Starting a new one costs another {creditLabel(IMAGE_CREDIT_COST)}.
              </p>
              <Link href="/dashboard/content?status=REVIEW" className="mt-3 inline-flex text-sm font-semibold text-primary-700 hover:text-primary-900">Open Content to review →</Link>
              {detached.jobId && <p className="mt-2 break-all text-xs text-ink-muted">Reference {detached.jobId}</p>}
            </div>
          )}

          {failure && showForm && (
            <div role="alert" className="mb-6 rounded-lg border border-error/25 bg-error/10 p-4">
              <p className="font-semibold text-error">We couldn&apos;t create your image</p>
              <p className="mt-1 text-sm text-ink">{failure.message}</p>
              {failure.code === "INSUFFICIENT_CREDITS" && (
                <Link href="/dashboard/billing" className="mt-3 inline-flex text-sm font-semibold text-primary-700 hover:text-primary-900">Go to Billing →</Link>
              )}
              <p className="mt-2 text-xs text-ink-muted">Your brief is still below. Change anything you like, then try again.</p>
            </div>
          )}
          {localError && <div role="alert" className="mb-6 rounded-lg border border-error/25 bg-error/10 p-4 text-sm text-error">{localError}</div>}

          {showForm && (
            <form
              className="card-surface p-5 sm:p-8"
              aria-labelledby="image-brief-title"
              noValidate
              onSubmit={(event) => {
                event.preventDefault();
                handleSubmit();
              }}
            >
              <h2 id="image-brief-title" className="font-display text-xl font-semibold text-ink">Your image brief</h2>
              <div className="mt-6 space-y-8">
                <div>
                  <label htmlFor="image-prompt" className="mb-2 block text-sm font-medium text-ink">
                    What should the image show? <span className="font-normal text-ink-muted">(required)</span>
                  </label>
                  <textarea
                    id="image-prompt"
                    value={form.prompt}
                    onChange={(event) => update({ prompt: event.target.value })}
                    maxLength={PROMPT_MAX}
                    rows={4}
                    aria-required="true"
                    aria-invalid={Boolean(fieldErrors.prompt)}
                    aria-describedby={fieldErrors.prompt ? "image-prompt-error image-prompt-help" : "image-prompt-help"}
                    className={fieldClass}
                    placeholder="A blue ceramic coffee cup on pale stone, soft morning light"
                  />
                  {fieldErrors.prompt && (
                    <p id="image-prompt-error" className="mt-1.5 text-xs font-medium text-error">{fieldErrors.prompt}</p>
                  )}
                  <p id="image-prompt-help" className="mt-1.5 flex justify-between gap-3 text-xs text-ink-muted">
                    <span>At least {PROMPT_MIN} characters. Mention the subject, setting and mood.</span>
                    <span aria-hidden="true">{form.prompt.length}/{PROMPT_MAX}</span>
                  </p>
                </div>
                <fieldset
                  id="image-template"
                  tabIndex={-1}
                  className="min-w-0"
                  aria-invalid={Boolean(fieldErrors.template)}
                  aria-describedby={fieldErrors.template ? "image-template-error" : undefined}
                >
                  <legend className="mb-3 text-sm font-medium text-ink">Style</legend>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {TEMPLATES.map((template) => (
                      <button
                        key={template.id}
                        type="button"
                        aria-pressed={form.template === template.id}
                        onClick={() => update({ template: template.id })}
                        className={`flex min-w-0 items-start gap-4 rounded-lg border p-4 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 ${form.template === template.id ? "border-primary-700 bg-primary-50" : "border-ink/15 bg-surface hover:border-primary-500"}`}
                      >
                        <span aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-ink/5 text-lg text-primary-700">{template.icon}</span>
                        <span className="min-w-0">
                          <span className="block font-semibold text-ink">{template.name}</span>
                          <span className="mt-0.5 block text-sm leading-5 text-ink-muted">{template.desc}</span>
                        </span>
                      </button>
                    ))}
                  </div>
                  {fieldErrors.template && <p id="image-template-error" className="mt-2 text-xs font-medium text-error">{fieldErrors.template}</p>}
                  <p className="mt-2 text-xs text-ink-muted">Selected: {templateName}</p>
                </fieldset>
                <fieldset
                  id="image-ratio"
                  tabIndex={-1}
                  className="min-w-0"
                  aria-invalid={Boolean(fieldErrors.ratio)}
                  aria-describedby={fieldErrors.ratio ? "image-ratio-error" : undefined}
                >
                  <legend className="mb-3 text-sm font-medium text-ink">Shape</legend>
                  <div className="flex flex-wrap gap-2">
                    {RATIOS.map((ratio) => (
                      <button
                        key={ratio.id}
                        type="button"
                        aria-pressed={form.ratio === ratio.id}
                        onClick={() => update({ ratio: ratio.id })}
                        className={`rounded-full border px-4 py-2 text-sm font-medium ${form.ratio === ratio.id ? "border-primary-700 bg-primary-700 text-white" : "border-ink/15 bg-surface-raised text-ink hover:border-primary-500"}`}
                      >
                        {ratio.name} · {ratio.desc}
                      </button>
                    ))}
                  </div>
                  {fieldErrors.ratio && <p id="image-ratio-error" className="mt-2 text-xs font-medium text-error">{fieldErrors.ratio}</p>}
                </fieldset>
                <div className="flex items-start gap-3">
                  <input
                    type="checkbox"
                    id="useMyBrand"
                    checked={form.useMyBrand}
                    onChange={(event) => update({ useMyBrand: event.target.checked })}
                    className="mt-0.5 h-5 w-5 shrink-0 rounded border-ink/30 text-accent focus:ring-accent"
                  />
                  <label htmlFor="useMyBrand" className="text-sm font-medium text-ink">
                    Use my brand <span className="font-normal text-ink-muted">(colors, tone and industry from your brand profile)</span>
                  </label>
                </div>
              </div>
              <div className="mt-8 flex flex-col gap-3 border-t border-ink/10 pt-5 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs text-ink-muted">You&apos;re only charged when an image is created.</p>
                <button
                  type="submit"
                  className="rounded-lg bg-accent px-7 py-3 text-sm font-semibold text-white hover:brightness-95"
                >
                  {failure ? "Try again" : "Generate"} · {creditLabel(IMAGE_CREDIT_COST)}
                </button>
              </div>
            </form>
          )}

          {working && (
            <section className="card-surface p-5 sm:p-8" aria-labelledby="image-progress-title">
              <h2 id="image-progress-title" className="sr-only">Image progress</h2>
              <Stepper steps={PROGRESS_STEPS} currentStep={status === "queued" ? 1 : 2} label="Image progress" />
              <div className="mt-8 text-center">
                <p className="font-display text-xl font-semibold text-ink">{status === "queued" ? "Waiting in line…" : "Creating your image…"}</p>
                <p className="mt-2 text-sm text-ink-muted">
                  {status === "queued"
                    ? "Your request is queued and starts as soon as an image creator is free."
                    : "Images can take a minute or two. Keep this page open to review it here."}
                </p>
                {jobId && <p className="mt-4 break-all text-xs text-ink-muted">Reference {jobId}</p>}
                <button
                  type="button"
                  onClick={cancelFollowing}
                  className="mt-6 rounded-lg border border-ink/15 px-5 py-2.5 text-sm font-medium text-ink hover:bg-ink/5"
                >
                  Cancel
                </button>
                <p className="mt-2 text-xs text-ink-muted">Cancel stops waiting here. The request keeps running on the server and the image will appear in Content.</p>
              </div>
            </section>
          )}

          {showResult && media && (
            <section className="card-surface p-5 sm:p-8" aria-labelledby="image-result-title">
              <Stepper steps={PROGRESS_STEPS} currentStep={4} label="Image progress" />
              <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_18rem]">
                <div className="relative w-full min-w-0 overflow-hidden rounded-xl border border-ink/10 bg-ink/5" style={{ aspectRatio: media.ratio.replace(":", " / ") }}>
                  <Image src={media.url} alt={altFromPrompt(media.prompt)} fill unoptimized sizes="(max-width: 1024px) 100vw, 700px" className="object-contain" />
                </div>
                <aside className="min-w-0 rounded-xl border border-ink/10 bg-surface p-5">
                  <h2 id="image-result-title" className="font-display text-xl font-semibold text-ink">Your image is ready</h2>
                  <p className="mt-1 text-sm text-ink-muted">Nothing is posted yet. It&apos;s waiting for review in Content.</p>
                  <dl className="mt-5 space-y-4 text-sm">
                    <div><dt className="text-ink-muted">Format</dt><dd className="mt-1 font-medium text-ink">{media.ratio} · {resultTemplateName}</dd></div>
                    <div><dt className="text-ink-muted">Saved</dt><dd className="mt-1 font-medium text-success">In Content, ready for review</dd></div>
                  </dl>
                  <div className="mt-6 space-y-3">
                    <Link href="/dashboard/content?status=REVIEW" className="block w-full rounded-lg bg-primary-700 px-4 py-2.5 text-center text-sm font-semibold text-white hover:bg-primary-900">Review in Content</Link>
                    <div className="grid grid-cols-2 gap-3">
                      <a href={media.url} download className="rounded-lg border border-ink/15 px-3 py-2.5 text-center text-sm font-medium text-ink hover:bg-ink/5">Download</a>
                      <a href={media.url} target="_blank" rel="noopener noreferrer" className="rounded-lg border border-ink/15 px-3 py-2.5 text-center text-sm font-medium text-ink hover:bg-ink/5">
                        Open<span className="sr-only"> full size in a new tab</span>
                      </a>
                    </div>
                    <button type="button" onClick={() => void handleGenerate()} className="w-full rounded-lg border border-ink/15 px-4 py-2.5 text-sm font-medium text-ink hover:bg-ink/5">Create another · {creditLabel(IMAGE_CREDIT_COST)}</button>
                    <button type="button" onClick={startNew} className="w-full rounded-lg px-4 py-2.5 text-sm font-medium text-ink-muted hover:bg-ink/5 hover:text-ink">Change brief</button>
                  </div>
                </aside>
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
