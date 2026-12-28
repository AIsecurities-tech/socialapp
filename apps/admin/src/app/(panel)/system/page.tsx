"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AdminApiError, adminApi } from "@/lib/client-api";
import { PanelError, PanelHeader, PanelLoading, PanelNotice } from "@/components/Panel";

interface Setting {
  key: string;
  category: string;
  label: string;
  description: string;
  kind: "STRING" | "NUMBER" | "BOOLEAN" | "JSON";
  value: string;
  defaultValue: string | null;
  updatedAt: string;
  updatedBy: string | null;
}

export default function SystemConfigurationPage() {
  const [settings, setSettings] = useState<Setting[]>([]);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ message: string; tone: "success" | "error" } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await adminApi<{ settings: Setting[] }>("/api/system-settings");
      setSettings(data.settings);
      setDrafts(Object.fromEntries(data.settings.map((setting) => [setting.key, setting.value])));
    } catch (caught) {
      setError(caught instanceof AdminApiError ? caught.detail : "System settings could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const grouped = useMemo(() => {
    const map = new Map<string, Setting[]>();
    for (const setting of settings) {
      map.set(setting.category, [...(map.get(setting.category) ?? []), setting]);
    }
    return [...map.entries()].sort(([left], [right]) => left.localeCompare(right));
  }, [settings]);

  async function save(setting: Setting) {
    setBusy(setting.key);
    setNotice(null);
    try {
      await adminApi("/api/system-settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key: setting.key, value: drafts[setting.key] ?? setting.value }),
      });
      setNotice({ message: `${setting.label} saved.`, tone: "success" });
      await load();
    } catch (caught) {
      setNotice({
        message: caught instanceof AdminApiError ? caught.detail : "The setting could not be saved.",
        tone: "error",
      });
    } finally {
      setBusy(null);
    }
  }

  return (
    <main className="mx-auto max-w-5xl p-4 sm:p-6 lg:p-8">
      <PanelHeader
        eyebrow="Platform"
        title="System configuration"
        description="Operator-editable configuration that survives a redeploy. Secrets are never stored here — those stay in environment variables, and API management reports only their presence."
      />
      {notice && <PanelNotice message={notice.message} tone={notice.tone} />}
      {error && <PanelError message={error} onRetry={() => void load()} />}

      {loading ? (
        <PanelLoading label="Loading system settings" />
      ) : (
        grouped.map(([category, rows]) => (
          <section key={category} aria-labelledby={`cat-${category}`} className="mt-10">
            <h2 id={`cat-${category}`} className="font-display text-xl font-semibold">
              {category}
            </h2>
            <div className="mt-4 space-y-4">
              {rows.map((setting) => {
                const draft = drafts[setting.key] ?? setting.value;
                const dirty = draft !== setting.value;
                const isDefault = setting.defaultValue !== null && setting.value === setting.defaultValue;
                return (
                  <div key={setting.key} className="card-surface p-5">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <label htmlFor={setting.key} className="font-semibold">
                        {setting.label}
                      </label>
                      <code className="rounded bg-white/10 px-2 py-0.5 text-xs text-ink-muted">{setting.key}</code>
                      <span className="rounded-full bg-white/10 px-2 py-0.5 text-xs text-ink-muted">{setting.kind}</span>
                      {!isDefault && setting.defaultValue !== null && (
                        <span className="rounded-full bg-primary-500/20 px-2 py-0.5 text-xs text-primary-200">Changed from default</span>
                      )}
                    </div>
                    <p className="mt-2 text-sm leading-6 text-ink-muted">{setting.description}</p>

                    <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
                      {setting.kind === "BOOLEAN" ? (
                        <select
                          id={setting.key}
                          value={draft}
                          onChange={(event) => setDrafts({ ...drafts, [setting.key]: event.target.value })}
                          className="w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2.5 text-sm sm:max-w-xs"
                        >
                          <option value="true">true</option>
                          <option value="false">false</option>
                        </select>
                      ) : setting.kind === "JSON" ? (
                        <textarea
                          id={setting.key}
                          value={draft}
                          onChange={(event) => setDrafts({ ...drafts, [setting.key]: event.target.value })}
                          rows={3}
                          spellCheck={false}
                          className="w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2.5 font-mono text-sm"
                        />
                      ) : (
                        <input
                          id={setting.key}
                          type={setting.kind === "NUMBER" ? "number" : "text"}
                          value={draft}
                          onChange={(event) => setDrafts({ ...drafts, [setting.key]: event.target.value })}
                          className="w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2.5 text-sm sm:max-w-md"
                        />
                      )}
                      <button
                        type="button"
                        onClick={() => void save(setting)}
                        disabled={!dirty || busy === setting.key}
                        className="shrink-0 rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-white hover:brightness-95 disabled:opacity-45"
                      >
                        {busy === setting.key ? "Saving…" : "Save"}
                      </button>
                      {dirty && setting.defaultValue !== null && (
                        <button
                          type="button"
                          onClick={() => setDrafts({ ...drafts, [setting.key]: setting.defaultValue as string })}
                          className="shrink-0 text-sm font-medium text-ink-muted underline"
                        >
                          Use default
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        ))
      )}
    </main>
  );
}
