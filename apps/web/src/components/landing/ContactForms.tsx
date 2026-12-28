"use client";

import { FormEvent, useId, useState } from "react";

type RequestType = "CONTACT" | "DEMO";
type FieldErrors = Partial<Record<"name" | "email" | "company" | "website" | "message", string[]>>;

interface Props {
  type: RequestType;
  submitLabel: string;
  showWebsite?: boolean;
  messageLabel: string;
  messagePlaceholder: string;
  messageRequired?: boolean;
}

export function ContactRequestForm({
  type,
  submitLabel,
  showWebsite = false,
  messageLabel,
  messagePlaceholder,
  messageRequired = false,
}: Props) {
  const uid = useId();
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);

    setSubmitting(true);
    setError(null);
    setSuccess(null);
    setFieldErrors({});

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type,
          name: String(data.get("name") ?? ""),
          email: String(data.get("email") ?? ""),
          company: String(data.get("company") ?? ""),
          ...(showWebsite ? { website: String(data.get("website") ?? "") } : {}),
          message: String(data.get("message") ?? ""),
        }),
      });
      const payload = await response.json().catch(() => ({}));

      if (!response.ok) {
        if (payload.fields) setFieldErrors(payload.fields as FieldErrors);
        throw new Error(typeof payload.error === "string" ? payload.error : "Submission failed.");
      }

      setSuccess(typeof payload.message === "string" ? payload.message : "Received. We'll be in touch.");
      form.reset();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Submission failed.");
    } finally {
      setSubmitting(false);
    }
  }

  const fieldClass =
    "w-full rounded-lg border border-ink/15 bg-surface-raised px-4 py-3 text-ink placeholder:text-ink-muted/70 focus:border-primary-700 focus:outline-none focus:ring-1 focus:ring-primary-700";

  return (
    <form action="/api/contact" method="POST" onSubmit={submit} className="space-y-4" noValidate>
      <div>
        <label htmlFor={`${uid}-name`} className="mb-1.5 block text-sm font-medium text-ink">Full name</label>
        <input id={`${uid}-name`} name="name" autoComplete="name" required maxLength={120} className={fieldClass} placeholder="Alex Morgan" />
        {fieldErrors.name && <p className="mt-1 text-xs text-error">{fieldErrors.name[0]}</p>}
      </div>

      <div>
        <label htmlFor={`${uid}-email`} className="mb-1.5 block text-sm font-medium text-ink">Work email</label>
        <input id={`${uid}-email`} name="email" type="email" autoComplete="email" required maxLength={200} className={fieldClass} placeholder="alex@company.com" />
        {fieldErrors.email && <p className="mt-1 text-xs text-error">{fieldErrors.email[0]}</p>}
      </div>

      <div>
        <label htmlFor={`${uid}-company`} className="mb-1.5 block text-sm font-medium text-ink">
          Company <span className="font-normal text-ink-muted">(optional)</span>
        </label>
        <input id={`${uid}-company`} name="company" autoComplete="organization" maxLength={160} className={fieldClass} placeholder="Bellavista Trattoria" />
        {fieldErrors.company && <p className="mt-1 text-xs text-error">{fieldErrors.company[0]}</p>}
      </div>

      {showWebsite && (
        <div>
          <label htmlFor={`${uid}-website`} className="mb-1.5 block text-sm font-medium text-ink">
            Website <span className="font-normal text-ink-muted">(optional)</span>
          </label>
          <input id={`${uid}-website`} name="website" type="url" maxLength={300} className={fieldClass} placeholder="https://example.com" />
          {fieldErrors.website && <p className="mt-1 text-xs text-error">{fieldErrors.website[0]}</p>}
        </div>
      )}

      <div>
        <label htmlFor={`${uid}-message`} className="mb-1.5 block text-sm font-medium text-ink">
          {messageLabel} {!messageRequired && <span className="font-normal text-ink-muted">(optional)</span>}
        </label>
        <textarea
          id={`${uid}-message`}
          name="message"
          rows={4}
          required={messageRequired}
          maxLength={2000}
          className={fieldClass}
          placeholder={messagePlaceholder}
        />
        {fieldErrors.message && <p className="mt-1 text-xs text-error">{fieldErrors.message[0]}</p>}
      </div>

      {error && <p role="alert" className="rounded-lg border border-error/25 bg-error/10 p-3 text-sm text-error">{error}</p>}
      {success && <p role="status" className="rounded-lg border border-success/25 bg-success/10 p-3 text-sm text-success">{success}</p>}

      <button
        type="submit"
        disabled={submitting}
        className="w-full rounded-lg bg-accent px-5 py-3 text-sm font-semibold text-white transition-[filter] hover:brightness-95 disabled:cursor-wait disabled:opacity-60"
      >
        {submitting ? "Sending…" : submitLabel}
      </button>
      <p className="text-xs leading-5 text-ink-muted">
        We use your details only to reply to this request.
      </p>
    </form>
  );
}
