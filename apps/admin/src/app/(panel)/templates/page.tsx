"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AdminApiError, adminApi } from "@/lib/client-api";
import { Metric, PanelEmpty, PanelError, PanelHeader, PanelLoading, PanelNotice } from "@/components/Panel";

interface Template {
  id: string;
  category: string;
  name: string;
  contentType: string;
  promptBody: string;
  captionStyle: string | null;
  hashtags: string[];
  cta: string | null;
  platform: string | null;
  createdAt: string;
}

const CONTENT_TYPES = [
  "PROMOTIONAL", "EDUCATIONAL", "PRODUCT", "SERVICE", "TESTIMONIAL", "ANNOUNCEMENT",
  "FESTIVAL", "SEASONAL", "LOCAL_EVENT", "QUESTION", "POLL", "STORY", "REEL", "TIKTOK", "CAROUSEL", "AD",
];
const PLATFORMS = ["INSTAGRAM", "FACEBOOK", "TIKTOK", "LINKEDIN", "X", "PINTEREST", "GOOGLE_BUSINESS"];

const EMPTY_FORM = {
  category: "",
  name: "",
  contentType: "PROMOTIONAL",
  promptBody: "",
  captionStyle: "",
  hashtags: "",
  cta: "",
  platform: "",
};

export default function TemplatesPage() {
  const [templates, setTemplates] = useState<Template[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [filter, setFilter] = useState("ALL");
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
      const data = await adminApi<{ templates: Template[]; categories: string[] }>("/api/templates");
      setTemplates(data.templates);
      setCategories(data.categories);
    } catch (caught) {
      setError(caught instanceof AdminApiError ? caught.detail : "Templates could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const visible = useMemo(
    () => (filter === "ALL" ? templates : templates.filter((template) => template.category === filter)),
    [templates, filter]
  );

  async function create(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setNotice(null);
    try {
      await adminApi("/api/templates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category: form.category.trim(),
          name: form.name.trim(),
          contentType: form.contentType,
          promptBody: form.promptBody,
          captionStyle: form.captionStyle.trim() || undefined,
          hashtags: form.hashtags
            .split(/[,\s]+/)
            .map((tag) => tag.replace(/^#/, "").trim())
            .filter(Boolean),
          cta: form.cta.trim() || undefined,
          platform: form.platform || undefined,
        }),
      });
      setNotice({ message: `Template “${form.name.trim()}” created.`, tone: "success" });
      setForm(EMPTY_FORM);
      await load();
    } catch (caught) {
      setNotice({ message: caught instanceof AdminApiError ? caught.detail : "The template could not be created.", tone: "error" });
    } finally {
      setSaving(false);
    }
  }

  async function remove(template: Template) {
    setBusy(template.id);
    setNotice(null);
    try {
      await adminApi("/api/templates", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: template.id }),
      });
      setNotice({ message: `Template “${template.name}” removed.`, tone: "success" });
      await load();
    } catch (caught) {
      setNotice({ message: caught instanceof AdminApiError ? caught.detail : "The template could not be removed.", tone: "error" });
    } finally {
      setBusy(null);
    }
  }

  return (
    <main className="mx-auto max-w-6xl p-4 sm:p-6 lg:p-8">
      <PanelHeader
        eyebrow="AI platform"
        title="Content templates"
        description="Industry starting points offered to clients during creation. Each template carries its own prompt body, caption style, hashtags, and call to action."
      />
      {notice && <PanelNotice message={notice.message} tone={notice.tone} />}
      {error && <PanelError message={error} onRetry={() => void load()} />}

      {loading ? (
        <PanelLoading label="Loading templates" />
      ) : (
        <>
          <section aria-label="Template summary" className="mt-8 grid gap-4 sm:grid-cols-3">
            <Metric label="Templates" value={templates.length} />
            <Metric label="Industry categories" value={categories.length} />
            <Metric label="Showing" value={visible.length} hint={filter === "ALL" ? "All categories" : filter} />
          </section>

          <section aria-labelledby="new-template-title" className="mt-10">
            <h2 id="new-template-title" className="font-display text-xl font-semibold">
              Add a template
            </h2>
            <form onSubmit={create} className="card-surface mt-4 space-y-4 p-5">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <label className="block">
                  <span className="text-sm font-medium">Industry category</span>
                  <input
                    required
                    list="template-categories"
                    value={form.category}
                    onChange={(event) => setForm({ ...form, category: event.target.value })}
                    placeholder="Restaurant"
                    className="mt-2 w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2.5 text-sm"
                  />
                  <datalist id="template-categories">
                    {categories.map((category) => (
                      <option key={category} value={category} />
                    ))}
                  </datalist>
                </label>
                <label className="block">
                  <span className="text-sm font-medium">Template name</span>
                  <input
                    required
                    value={form.name}
                    onChange={(event) => setForm({ ...form, name: event.target.value })}
                    placeholder="Weekend special"
                    className="mt-2 w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2.5 text-sm"
                  />
                </label>
                <label className="block">
                  <span className="text-sm font-medium">Content type</span>
                  <select
                    value={form.contentType}
                    onChange={(event) => setForm({ ...form, contentType: event.target.value })}
                    className="mt-2 w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2.5 text-sm"
                  >
                    {CONTENT_TYPES.map((type) => (
                      <option key={type} value={type}>
                        {type.replace("_", " ")}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  <span className="text-sm font-medium">Platform</span>
                  <select
                    value={form.platform}
                    onChange={(event) => setForm({ ...form, platform: event.target.value })}
                    className="mt-2 w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2.5 text-sm"
                  >
                    <option value="">Any platform</option>
                    {PLATFORMS.map((platform) => (
                      <option key={platform} value={platform}>
                        {platform.replaceAll("_", " ")}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <label className="block">
                <span className="text-sm font-medium">Prompt body</span>
                <textarea
                  required
                  minLength={10}
                  rows={5}
                  value={form.promptBody}
                  onChange={(event) => setForm({ ...form, promptBody: event.target.value })}
                  spellCheck={false}
                  className="mt-2 w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2.5 font-mono text-sm"
                />
              </label>

              <div className="grid gap-4 sm:grid-cols-3">
                <label className="block">
                  <span className="text-sm font-medium">Caption style</span>
                  <input
                    value={form.captionStyle}
                    onChange={(event) => setForm({ ...form, captionStyle: event.target.value })}
                    placeholder="Short, warm, one emoji"
                    className="mt-2 w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2.5 text-sm"
                  />
                </label>
                <label className="block">
                  <span className="text-sm font-medium">Hashtags</span>
                  <input
                    value={form.hashtags}
                    onChange={(event) => setForm({ ...form, hashtags: event.target.value })}
                    placeholder="foodie localeats weekend"
                    className="mt-2 w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2.5 text-sm"
                  />
                </label>
                <label className="block">
                  <span className="text-sm font-medium">Call to action</span>
                  <input
                    value={form.cta}
                    onChange={(event) => setForm({ ...form, cta: event.target.value })}
                    placeholder="Book a table tonight"
                    className="mt-2 w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2.5 text-sm"
                  />
                </label>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-white hover:brightness-95 disabled:opacity-45"
                >
                  {saving ? "Creating…" : "Create template"}
                </button>
              </div>
            </form>
          </section>

          <section aria-labelledby="library-title" className="mt-10">
            <h2 id="library-title" className="font-display text-xl font-semibold">
              Template library
            </h2>

            {categories.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-2">
                {["ALL", ...categories].map((category) => (
                  <button
                    key={category}
                    type="button"
                    onClick={() => setFilter(category)}
                    aria-pressed={filter === category}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold ${
                      filter === category ? "bg-accent text-white" : "bg-white/10 text-ink-muted hover:bg-white/15"
                    }`}
                  >
                    {category}
                  </button>
                ))}
              </div>
            )}

            {visible.length === 0 ? (
              <PanelEmpty
                title="No templates yet"
                description="Without templates, clients start from a blank brief. Adding a few per industry is the fastest way to raise output quality."
              />
            ) : (
              <ul className="mt-4 grid gap-4 lg:grid-cols-2">
                {visible.map((template) => (
                  <li key={template.id} className="card-surface p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-primary-500">{template.category}</p>
                        <h3 className="mt-1 font-display text-lg font-semibold">{template.name}</h3>
                        <p className="mt-1 text-xs text-ink-muted">
                          {template.contentType.replace("_", " ")}
                          {template.platform ? ` · ${template.platform.replaceAll("_", " ")}` : " · any platform"}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void remove(template)}
                        disabled={busy === template.id}
                        className="shrink-0 rounded-lg border border-error/30 px-3 py-1.5 text-xs font-medium text-red-300 hover:bg-error/10 disabled:opacity-55"
                      >
                        {busy === template.id ? "Removing…" : "Remove"}
                      </button>
                    </div>
                    <pre className="mt-3 max-h-32 overflow-auto whitespace-pre-wrap rounded bg-black/30 p-3 font-mono text-xs text-ink-muted">
                      {template.promptBody}
                    </pre>
                    {template.captionStyle && <p className="mt-2 text-xs text-ink-muted">Style: {template.captionStyle}</p>}
                    {template.cta && <p className="mt-1 text-xs text-ink-muted">CTA: {template.cta}</p>}
                    {template.hashtags.length > 0 && (
                      <p className="mt-1 text-xs text-ink-muted">{template.hashtags.map((tag) => `#${tag}`).join(" ")}</p>
                    )}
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
