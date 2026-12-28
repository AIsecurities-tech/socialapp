"use client";

import { useCallback, useEffect, useState } from "react";
import { AdminApiError, adminApi } from "@/lib/client-api";
import { Metric, PanelEmpty, PanelError, PanelHeader, PanelLoading, PanelNotice, StatusPill } from "@/components/Panel";

interface Version {
  id: string;
  versionNumber: number;
  systemPrompt: string;
  userPrompt: string;
  variables: string[];
  isActive: boolean;
  createdAt: string;
}

interface Template {
  id: string;
  key: string;
  versions: Version[];
  activeVersion: number | null;
}

const EMPTY_FORM = { key: "", systemPrompt: "", userPrompt: "", variables: "", isActive: true };

export default function PromptsPage() {
  const [templates, setTemplates] = useState<Template[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ message: string; tone: "success" | "error" } | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await adminApi<{ templates: Template[] }>("/api/prompts");
      setTemplates(data.templates);
    } catch (caught) {
      setError(caught instanceof AdminApiError ? caught.detail : "Prompts could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function createVersion(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setNotice(null);
    try {
      await adminApi("/api/prompts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          key: form.key.trim(),
          systemPrompt: form.systemPrompt,
          userPrompt: form.userPrompt,
          variables: form.variables.split(",").map(v => v.trim()).filter(Boolean),
          isActive: form.isActive,
        }),
      });
      setNotice({ message: `Saved a new version of ${form.key.trim()}.`, tone: "success" });
      setForm(EMPTY_FORM);
      await load();
    } catch (caught) {
      setNotice({ message: caught instanceof AdminApiError ? caught.detail : "The prompt could not be saved.", tone: "error" });
    } finally {
      setSaving(false);
    }
  }

  async function activate(version: Version, templateKey: string) {
    setBusy(version.id);
    setNotice(null);
    try {
      await adminApi("/api/prompts", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ versionId: version.id }),
      });
      setNotice({ message: `${templateKey} is now serving version ${version.versionNumber}.`, tone: "success" });
      await load();
    } catch (caught) {
      setNotice({ message: caught instanceof AdminApiError ? caught.detail : "The version could not be activated.", tone: "error" });
    } finally {
      setBusy(null);
    }
  }

  const totalVersions = templates.reduce((sum, template) => sum + template.versions.length, 0);
  const withoutActive = templates.filter((template) => template.activeVersion === null).length;

  return (
    <main className="mx-auto max-w-6xl p-4 sm:p-6 lg:p-8">
      <PanelHeader
        eyebrow="AI platform"
        title="Prompt management"
        description="Versioned generation prompts. Versions are append-only, so a change that makes output worse can always be rolled back to the version that worked."
      />
      {notice && <PanelNotice message={notice.message} tone={notice.tone} />}
      {error && <PanelError message={error} onRetry={() => void load()} />}

      {loading ? (
        <PanelLoading label="Loading prompts" />
      ) : (
        <>
          <section aria-label="Prompt summary" className="mt-8 grid gap-4 sm:grid-cols-3">
            <Metric label="Prompt keys" value={templates.length} />
            <Metric label="Versions stored" value={totalVersions} />
            <Metric
              label="Keys with no active version"
              value={withoutActive}
              highlight={withoutActive > 0}
              hint={withoutActive > 0 ? "These fall back to built-in prompts" : undefined}
            />
          </section>

          <section aria-labelledby="new-title" className="mt-10">
            <h2 id="new-title" className="font-display text-xl font-semibold">
              Add a version
            </h2>
            <p className="mt-2 text-sm text-ink-muted">
              Using an existing key adds the next version to it. A new key creates a new prompt template.
            </p>
            <form onSubmit={createVersion} className="card-surface mt-4 space-y-4 p-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="text-sm font-medium">Prompt key</span>
                  <input
                    required
                    value={form.key}
                    onChange={(event) => setForm({ ...form, key: event.target.value })}
                    placeholder="instagram_caption"
                    pattern="[a-z0-9_.\-]+"
                    className="mt-2 w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2.5 font-mono text-sm"
                  />
                  <span className="mt-1 block text-xs text-ink-muted">Lowercase letters, numbers, dots, dashes, underscores.</span>
                </label>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block">
                    <span className="text-sm font-medium">Variables (comma separated)</span>
                    <input
                      value={form.variables}
                      onChange={(event) => setForm({ ...form, variables: event.target.value })}
                      placeholder="businessContextString, goal, inputs"
                      className="mt-2 w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2.5 text-sm"
                    />
                  </label>
                </div>
              </div>

              <label className="block">
                <span className="text-sm font-medium">System Prompt</span>
                <textarea
                  required
                  minLength={10}
                  rows={8}
                  value={form.systemPrompt}
                  onChange={(event) => setForm({ ...form, systemPrompt: event.target.value })}
                  spellCheck={false}
                  placeholder="You are writing for {{businessContextString}}..."
                  className="mt-2 w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2.5 font-mono text-sm"
                />
              </label>

              <label className="block">
                <span className="text-sm font-medium">User Prompt</span>
                <textarea
                  rows={4}
                  value={form.userPrompt}
                  onChange={(event) => setForm({ ...form, userPrompt: event.target.value })}
                  spellCheck={false}
                  placeholder="Generate a post for..."
                  className="mt-2 w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2.5 font-mono text-sm"
                />
              </label>

              <div className="flex flex-wrap items-end gap-4">
                <label className="flex items-center gap-2 pb-3">
                  <input
                    type="checkbox"
                    checked={form.isActive}
                    onChange={(event) => setForm({ ...form, isActive: event.target.checked })}
                    className="h-4 w-4"
                  />
                  <span className="text-sm">Activate immediately</span>
                </label>
                <button
                  type="submit"
                  disabled={saving}
                  className="ml-auto rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-white hover:brightness-95 disabled:opacity-45"
                >
                  {saving ? "Saving…" : "Save version"}
                </button>
              </div>
            </form>
          </section>

          <section aria-labelledby="existing-title" className="mt-10">
            <h2 id="existing-title" className="font-display text-xl font-semibold">
              Prompt library
            </h2>
            {templates.length === 0 ? (
              <PanelEmpty
                title="No prompts are stored"
                description="Generation currently uses the prompts built into the application code. Adding a version here overrides them."
              />
            ) : (
              <ul className="mt-4 space-y-3">
                {templates.map((template) => (
                  <li key={template.id} className="card-surface p-5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <code className="text-sm font-semibold">{template.key}</code>
                        <p className="mt-1 text-xs text-ink-muted">
                          {template.versions.length} version{template.versions.length === 1 ? "" : "s"} ·{" "}
                          {template.activeVersion === null ? "no active version" : `serving v${template.activeVersion}`}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setExpanded(expanded === template.id ? null : template.id)}
                        aria-expanded={expanded === template.id}
                        className="rounded-lg border border-white/15 px-3.5 py-2 text-xs font-medium hover:bg-white/10"
                      >
                        {expanded === template.id ? "Hide versions" : "Show versions"}
                      </button>
                    </div>

                    {expanded === template.id && (
                      <ul className="mt-4 space-y-3 border-t border-white/10 pt-4">
                        {template.versions.map((version) => (
                          <li key={version.id} className="rounded-lg border border-white/10 bg-white/[0.03] p-4">
                            <div className="flex flex-wrap items-center justify-between gap-3">
                              <div className="flex flex-wrap items-center gap-2.5">
                                <span className="text-sm font-semibold">v{version.versionNumber}</span>
                                <StatusPill
                                  value={version.isActive ? "ACTIVE" : "DRAFT"}
                                  tone={version.isActive ? "ok" : "muted"}
                                />
                              </div>
                              {!version.isActive && (
                                <button
                                  type="button"
                                  onClick={() => void activate(version, template.key)}
                                  disabled={busy === version.id}
                                  className="rounded-lg border border-white/15 px-3 py-1.5 text-xs font-medium hover:bg-white/10 disabled:opacity-55"
                                >
                                  {busy === version.id ? "Activating…" : "Make active"}
                                </button>
                              )}
                            </div>
                            <pre className="mt-3 max-h-56 overflow-auto whitespace-pre-wrap rounded bg-black/30 p-3 font-mono text-xs text-ink-muted">
                              {version.systemPrompt}
                            </pre>
                            {version.userPrompt && (
                              <pre className="mt-3 max-h-56 overflow-auto whitespace-pre-wrap rounded bg-black/30 p-3 font-mono text-xs text-ink-muted">
                                {version.userPrompt}
                              </pre>
                            )}
                            <p className="mt-2 text-xs text-ink-muted">Created {new Date(version.createdAt).toLocaleString()}</p>
                          </li>
                        ))}
                      </ul>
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
