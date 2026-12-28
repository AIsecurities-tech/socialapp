"use client";

import { useCallback, useEffect, useState } from "react";
import { AdminApiError, adminApi } from "@/lib/client-api";
import { Metric, PanelEmpty, PanelError, PanelHeader, PanelLoading, PanelNotice, StatusPill } from "@/components/Panel";

interface Testimonial {
  id: string;
  authorName: string;
  authorRole: string | null;
  company: string | null;
  quote: string;
  isPublished: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

const EMPTY_FORM = { authorName: "", authorRole: "", company: "", quote: "", sortOrder: "100", isPublished: false };

export default function TestimonialsPage() {
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
  const [publishedCount, setPublishedCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ message: string; tone: "success" | "error" } | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await adminApi<{ testimonials: Testimonial[]; publishedCount: number }>("/api/testimonials");
      setTestimonials(data.testimonials);
      setPublishedCount(data.publishedCount);
    } catch (caught) {
      setError(caught instanceof AdminApiError ? caught.detail : "Testimonials could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function create(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setNotice(null);
    try {
      await adminApi("/api/testimonials", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          authorName: form.authorName.trim(),
          authorRole: form.authorRole.trim() || undefined,
          company: form.company.trim() || undefined,
          quote: form.quote.trim(),
          sortOrder: Number(form.sortOrder),
          isPublished: form.isPublished,
        }),
      });
      setNotice({
        message: form.isPublished ? "Testimonial created and published to the landing page." : "Testimonial saved as unpublished.",
        tone: "success",
      });
      setForm(EMPTY_FORM);
      await load();
    } catch (caught) {
      setNotice({ message: caught instanceof AdminApiError ? caught.detail : "The testimonial could not be created.", tone: "error" });
    } finally {
      setSaving(false);
    }
  }

  async function togglePublished(testimonial: Testimonial) {
    setBusy(testimonial.id);
    setNotice(null);
    try {
      await adminApi("/api/testimonials", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: testimonial.id, isPublished: !testimonial.isPublished }),
      });
      setNotice({
        message: `${testimonial.authorName}'s quote is now ${testimonial.isPublished ? "hidden" : "live on the landing page"}.`,
        tone: "success",
      });
      await load();
    } catch (caught) {
      setNotice({ message: caught instanceof AdminApiError ? caught.detail : "The testimonial could not be updated.", tone: "error" });
    } finally {
      setBusy(null);
    }
  }

  async function remove(testimonial: Testimonial) {
    setBusy(testimonial.id);
    setNotice(null);
    try {
      await adminApi("/api/testimonials", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: testimonial.id }),
      });
      setNotice({ message: "Testimonial removed.", tone: "success" });
      await load();
    } catch (caught) {
      setNotice({ message: caught instanceof AdminApiError ? caught.detail : "The testimonial could not be removed.", tone: "error" });
    } finally {
      setBusy(null);
    }
  }

  return (
    <main className="mx-auto max-w-5xl p-4 sm:p-6 lg:p-8">
      <PanelHeader
        eyebrow="Growth"
        title="Testimonials"
        description="Customer quotes for the public landing page. Nothing is published by default, so the site never shows a voice that was not explicitly approved."
      />
      {notice && <PanelNotice message={notice.message} tone={notice.tone} />}
      {error && <PanelError message={error} onRetry={() => void load()} />}

      {loading ? (
        <PanelLoading label="Loading testimonials" />
      ) : (
        <>
          <section aria-label="Testimonial summary" className="mt-8 grid gap-4 sm:grid-cols-3">
            <Metric label="Stored" value={testimonials.length} />
            <Metric label="Live on the landing page" value={publishedCount} highlight={publishedCount > 0} />
            <Metric label="Unpublished" value={testimonials.length - publishedCount} />
          </section>

          {publishedCount === 0 && (
            <div className="mt-6 rounded-lg border border-white/10 bg-white/[0.03] p-4 text-sm text-ink-muted">
              No testimonials are published, so the landing page omits the section entirely rather than showing an empty shell or
              placeholder quotes.
            </div>
          )}

          <section aria-labelledby="new-title" className="mt-10">
            <h2 id="new-title" className="font-display text-xl font-semibold">
              Add a testimonial
            </h2>
            <form onSubmit={create} className="card-surface mt-4 space-y-4 p-5">
              <div className="grid gap-4 sm:grid-cols-3">
                <label className="block">
                  <span className="text-sm font-medium">Author name</span>
                  <input
                    required
                    minLength={2}
                    value={form.authorName}
                    onChange={(event) => setForm({ ...form, authorName: event.target.value })}
                    className="mt-2 w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2.5 text-sm"
                  />
                </label>
                <label className="block">
                  <span className="text-sm font-medium">Role</span>
                  <input
                    value={form.authorRole}
                    onChange={(event) => setForm({ ...form, authorRole: event.target.value })}
                    placeholder="Owner"
                    className="mt-2 w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2.5 text-sm"
                  />
                </label>
                <label className="block">
                  <span className="text-sm font-medium">Company</span>
                  <input
                    value={form.company}
                    onChange={(event) => setForm({ ...form, company: event.target.value })}
                    className="mt-2 w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2.5 text-sm"
                  />
                </label>
              </div>

              <label className="block">
                <span className="text-sm font-medium">Quote</span>
                <textarea
                  required
                  minLength={20}
                  maxLength={1000}
                  rows={4}
                  value={form.quote}
                  onChange={(event) => setForm({ ...form, quote: event.target.value })}
                  className="mt-2 w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2.5 text-sm"
                />
                <span className="mt-1 block text-xs text-ink-muted">
                  Use the customer&apos;s own words. At least 20 characters so a quote is never a fragment.
                </span>
              </label>

              <div className="flex flex-wrap items-end gap-4">
                <label className="block">
                  <span className="text-sm font-medium">Sort order</span>
                  <input
                    type="number"
                    min="0"
                    max="999"
                    value={form.sortOrder}
                    onChange={(event) => setForm({ ...form, sortOrder: event.target.value })}
                    className="mt-2 w-28 rounded-lg border border-white/15 bg-white/5 px-3 py-2.5 text-sm"
                  />
                </label>
                <label className="flex items-center gap-2 pb-3">
                  <input
                    type="checkbox"
                    checked={form.isPublished}
                    onChange={(event) => setForm({ ...form, isPublished: event.target.checked })}
                    className="h-4 w-4"
                  />
                  <span className="text-sm">Publish immediately</span>
                </label>
                <button
                  type="submit"
                  disabled={saving}
                  className="ml-auto rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-white hover:brightness-95 disabled:opacity-45"
                >
                  {saving ? "Saving…" : "Add testimonial"}
                </button>
              </div>
            </form>
          </section>

          <section aria-labelledby="list-title" className="mt-10">
            <h2 id="list-title" className="font-display text-xl font-semibold">
              Stored testimonials
            </h2>
            {testimonials.length === 0 ? (
              <PanelEmpty
                title="No testimonials stored"
                description="Add real customer quotes here. Until then the landing page simply does not claim any."
              />
            ) : (
              <ul className="mt-4 space-y-4">
                {testimonials.map((testimonial) => (
                  <li key={testimonial.id} className="card-surface p-5">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <h3 className="font-semibold">{testimonial.authorName}</h3>
                          <StatusPill
                            value={testimonial.isPublished ? "Published" : "Unpublished"}
                            tone={testimonial.isPublished ? "ok" : "muted"}
                          />
                          <span className="text-xs text-ink-muted">order {testimonial.sortOrder}</span>
                        </div>
                        <p className="mt-1 text-xs text-ink-muted">
                          {[testimonial.authorRole, testimonial.company].filter(Boolean).join(", ") || "No role or company recorded"}
                        </p>
                      </div>
                      <div className="flex shrink-0 gap-2">
                        <button
                          type="button"
                          onClick={() => void togglePublished(testimonial)}
                          disabled={busy === testimonial.id}
                          className="rounded-lg border border-white/15 px-3.5 py-2 text-xs font-medium hover:bg-white/10 disabled:opacity-55"
                        >
                          {busy === testimonial.id ? "Saving…" : testimonial.isPublished ? "Unpublish" : "Publish"}
                        </button>
                        <button
                          type="button"
                          onClick={() => void remove(testimonial)}
                          disabled={busy === testimonial.id}
                          className="rounded-lg border border-error/30 px-3.5 py-2 text-xs font-medium text-red-300 hover:bg-error/10 disabled:opacity-55"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                    <blockquote className="mt-4 border-l-2 border-accent/50 pl-4 text-sm leading-6 text-ink-muted">
                      {testimonial.quote}
                    </blockquote>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </main>
  );
}
