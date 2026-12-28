"use client";

import { useCallback, useEffect, useState } from "react";
import { AdminApiError, adminApi } from "@/lib/client-api";
import { PanelError, PanelHeader, PanelLoading, PanelNotice } from "@/components/Panel";

interface Theme {
  colorPrimary: string;
  colorAccent: string;
  colorSurface: string;
  colorSurfaceDk: string;
  colorInk: string;
  colorInkDk: string;
  fontDisplay: string;
  fontBody: string;
  radiusPx: number;
  logoUrl: string | null;
  faviconEmoji: string;
  siteName: string;
  tagline: string;
}

type ResetScope = "all" | "colors" | "fonts" | "shape" | "identity";

const DISPLAY_FONTS = ["Fraunces", "Playfair Display", "Space Grotesk", "Sora", "DM Serif Display", "Cormorant"];
const BODY_FONTS = ["Inter", "DM Sans", "Poppins", "Sora", "Work Sans", "Manrope"];

const COLOR_FIELDS: { key: keyof Theme; label: string }[] = [
  { key: "colorPrimary", label: "Primary" },
  { key: "colorAccent", label: "Accent" },
  { key: "colorSurface", label: "Light surface" },
  { key: "colorInk", label: "Light ink" },
  { key: "colorSurfaceDk", label: "Dark surface" },
  { key: "colorInkDk", label: "Dark ink" },
];

const FIELD_CLASS =
  "w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/25";

export default function DesignPage() {
  const [theme, setTheme] = useState<Theme | null>(null);
  const [saved, setSaved] = useState<Theme | null>(null);
  const [defaults, setDefaults] = useState<Theme | null>(null);
  const [canManage, setCanManage] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState<ResetScope | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ message: string; tone: "success" | "error" } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [themeData, sessionData] = await Promise.all([
        adminApi<{ theme: Theme; defaults: Theme }>("/api/theme"),
        adminApi<{ admin: { role: string } }>("/api/auth/me"),
      ]);
      setTheme(themeData.theme);
      setSaved(themeData.theme);
      setDefaults(themeData.defaults);
      setCanManage(sessionData.admin.role === "SUPER_ADMIN");
    } catch (caught) {
      setError(caught instanceof AdminApiError ? caught.detail : "Theme could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function save() {
    if (!theme || !canManage) return;
    setSaving(true);
    setNotice(null);
    try {
      const result = await adminApi<{ theme: Theme }>("/api/theme", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(theme),
      });
      setTheme(result.theme);
      setSaved(result.theme);
      setNotice({ message: "Active theme updated. The public and client apps pick it up on their next request.", tone: "success" });
    } catch (caught) {
      setNotice({ message: caught instanceof AdminApiError ? caught.detail : "Theme could not be updated.", tone: "error" });
    } finally {
      setSaving(false);
    }
  }

  /** Writes the shipped defaults for one scope, then reloads what was stored. */
  async function reset(scope: ResetScope, label: string) {
    if (!canManage) return;
    setResetting(scope);
    setNotice(null);
    try {
      const result = await adminApi<{ theme: Theme; defaults: Theme }>("/api/theme", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scope }),
      });
      setTheme(result.theme);
      setSaved(result.theme);
      setDefaults(result.defaults);
      setNotice({ message: `${label} restored to the shipped defaults and saved.`, tone: "success" });
    } catch (caught) {
      setNotice({ message: caught instanceof AdminApiError ? caught.detail : "Theme could not be reset.", tone: "error" });
    } finally {
      setResetting(null);
    }
  }

  // Defined before the loading/error guards so the page always renders its
  // title, matching every other panel screen. The guards used to return a bare
  // skeleton, which meant the server-rendered HTML carried no page title at all
  // and the screen appeared briefly as an unlabelled block.
  const header = (
    <PanelHeader
      eyebrow="Platform"
      title="Design and branding"
      description="The single active token set used by the public and client applications. Every field can be restored to the value the product ships with."
      action={
        <button
          type="button"
          onClick={() => void reset("all", "Everything")}
          disabled={!canManage || resetting !== null}
          className="rounded-lg border border-white/15 px-4 py-2.5 text-sm font-medium hover:bg-white/10 disabled:opacity-45"
        >
          {resetting === "all" ? "Resetting…" : "Reset everything"}
        </button>
      }
    />
  );

  if (loading) {
    return (
      <main className="mx-auto max-w-6xl p-4 sm:p-6 lg:p-8">
        {header}
        <div className="mt-8">
          <PanelLoading label="Loading theme" />
        </div>
      </main>
    );
  }
  if (error && !theme) {
    return (
      <main className="mx-auto max-w-6xl p-4 sm:p-6 lg:p-8">
        {header}
        <div className="mt-8">
          <PanelError message={error} onRetry={() => void load()} />
        </div>
      </main>
    );
  }
  if (!theme || !defaults || !saved) {
    return <main className="mx-auto max-w-6xl p-4 sm:p-6 lg:p-8">{header}</main>;
  }

  const dirty = JSON.stringify(theme) !== JSON.stringify(saved);
  const differsFromDefault = (key: keyof Theme) => theme[key] !== defaults[key];
  const scopeIsDefault = (keys: (keyof Theme)[]) => keys.every((key) => !differsFromDefault(key));

  const colorKeys = COLOR_FIELDS.map((field) => field.key);
  const fontKeys: (keyof Theme)[] = ["fontDisplay", "fontBody"];
  const identityKeys: (keyof Theme)[] = ["siteName", "tagline", "faviconEmoji", "logoUrl"];

  return (
    <main className="mx-auto max-w-6xl p-4 sm:p-6 lg:p-8">
      {header}

      {!canManage && (
        <p className="mt-3 text-xs text-warning">Read-only access. Theme changes and resets require SUPER_ADMIN.</p>
      )}
      {notice && <PanelNotice message={notice.message} tone={notice.tone} />}
      {error && <PanelError message={error} />}

      <div className="mt-8 grid gap-8 xl:grid-cols-2">
        <div className="space-y-6">
          <Section
            title="Identity"
            isDefault={scopeIsDefault(identityKeys)}
            canManage={canManage}
            resetting={resetting === "identity"}
            disabled={resetting !== null}
            onReset={() => void reset("identity", "Identity")}
          >
            <Field label="Site name" changed={differsFromDefault("siteName")}>
              <input
                className={FIELD_CLASS}
                value={theme.siteName}
                maxLength={60}
                onChange={(event) => setTheme({ ...theme, siteName: event.target.value })}
              />
            </Field>
            <Field label="Tagline" changed={differsFromDefault("tagline")}>
              <input
                className={FIELD_CLASS}
                value={theme.tagline}
                maxLength={180}
                onChange={(event) => setTheme({ ...theme, tagline: event.target.value })}
              />
            </Field>
            <Field label="Favicon symbol" changed={differsFromDefault("faviconEmoji")}>
              <input
                className={`${FIELD_CLASS} max-w-28 text-center text-xl`}
                value={theme.faviconEmoji}
                maxLength={4}
                onChange={(event) => setTheme({ ...theme, faviconEmoji: event.target.value })}
              />
            </Field>
            <Field label="Logo URL" changed={differsFromDefault("logoUrl")} hint="Leave empty to show the site name as text.">
              <input
                className={FIELD_CLASS}
                type="url"
                placeholder="https://…"
                value={theme.logoUrl ?? ""}
                onChange={(event) => setTheme({ ...theme, logoUrl: event.target.value || null })}
              />
            </Field>
          </Section>

          <Section
            title="Colours"
            isDefault={scopeIsDefault(colorKeys)}
            canManage={canManage}
            resetting={resetting === "colors"}
            disabled={resetting !== null}
            onReset={() => void reset("colors", "Colours")}
          >
            <div className="grid gap-4 sm:grid-cols-2">
              {COLOR_FIELDS.map((field) => (
                <ColorField
                  key={String(field.key)}
                  label={field.label}
                  value={theme[field.key] as string}
                  changed={differsFromDefault(field.key)}
                  defaultValue={defaults[field.key] as string}
                  onChange={(value) => setTheme({ ...theme, [field.key]: value })}
                />
              ))}
            </div>
          </Section>

          <Section
            title="Typography"
            isDefault={scopeIsDefault(fontKeys)}
            canManage={canManage}
            resetting={resetting === "fonts"}
            disabled={resetting !== null}
            onReset={() => void reset("fonts", "Fonts")}
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Display font" changed={differsFromDefault("fontDisplay")} hint={`Default: ${defaults.fontDisplay}`}>
                <select
                  className={FIELD_CLASS}
                  value={theme.fontDisplay}
                  onChange={(event) => setTheme({ ...theme, fontDisplay: event.target.value })}
                >
                  {DISPLAY_FONTS.map((font) => (
                    <option key={font} value={font} className="text-black">
                      {font}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Body font" changed={differsFromDefault("fontBody")} hint={`Default: ${defaults.fontBody}`}>
                <select
                  className={FIELD_CLASS}
                  value={theme.fontBody}
                  onChange={(event) => setTheme({ ...theme, fontBody: event.target.value })}
                >
                  {BODY_FONTS.map((font) => (
                    <option key={font} value={font} className="text-black">
                      {font}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            <div className="mt-4 rounded-lg border border-white/10 bg-black/20 p-4">
              <p style={{ fontFamily: theme.fontDisplay }} className="text-xl font-semibold">
                {theme.siteName} display type
              </p>
              <p style={{ fontFamily: theme.fontBody }} className="mt-1.5 text-sm text-ink-muted">
                Body type sample — the quick brown fox jumps over the lazy dog.
              </p>
            </div>
          </Section>

          <Section
            title="Shape"
            isDefault={scopeIsDefault(["radiusPx"])}
            canManage={canManage}
            resetting={resetting === "shape"}
            disabled={resetting !== null}
            onReset={() => void reset("shape", "Corner radius")}
          >
            <Field
              label={`Corner radius — ${theme.radiusPx}px`}
              changed={differsFromDefault("radiusPx")}
              hint={`Default: ${defaults.radiusPx}px`}
            >
              <input
                type="range"
                min={4}
                max={24}
                value={theme.radiusPx}
                onChange={(event) => setTheme({ ...theme, radiusPx: Number(event.target.value) })}
                className="w-full accent-amber-500"
              />
            </Field>
          </Section>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => void save()}
              disabled={!canManage || saving || !dirty}
              className="rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-40"
            >
              {saving ? "Applying…" : "Apply active theme"}
            </button>
            {dirty && (
              <button
                type="button"
                onClick={() => setTheme(saved)}
                className="text-sm font-medium text-ink-muted underline underline-offset-2 hover:text-ink"
              >
                Discard unsaved changes
              </button>
            )}
            {!dirty && <span className="text-xs text-ink-muted">No unsaved changes.</span>}
          </div>
        </div>

        <section aria-labelledby="theme-preview-title" className="rounded-xl border border-white/10 p-5 sm:p-6">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 id="theme-preview-title" className="font-display text-lg font-semibold">
              Live preview
            </h2>
            <span className="text-xs text-ink-muted">{dirty ? "Unsaved values" : "Saved values"}</span>
          </div>
          <div className="rounded-xl p-6" style={{ background: theme.colorSurface, color: theme.colorInk }}>
            <p className="text-xs opacity-60">{theme.siteName}</p>
            <h3 style={{ fontFamily: theme.fontDisplay, fontSize: "1.75rem", marginTop: 8 }}>{theme.tagline}</h3>
            <div
              style={{
                marginTop: 24,
                padding: 18,
                borderRadius: theme.radiusPx,
                background: "#ffffff",
                border: `1px solid ${theme.colorInk}22`,
              }}
            >
              <p style={{ fontFamily: theme.fontDisplay, fontSize: "1.1rem", fontWeight: 600 }}>Review before publishing</p>
              <p style={{ fontFamily: theme.fontBody, marginTop: 6, opacity: 0.72, lineHeight: 1.6 }}>
                A compact preview of the active surface, type, colour, and radius tokens.
              </p>
              <button
                type="button"
                style={{
                  marginTop: 16,
                  background: theme.colorAccent,
                  color: "#fff",
                  padding: "9px 16px",
                  borderRadius: theme.radiusPx,
                  border: "none",
                  fontFamily: theme.fontBody,
                  fontWeight: 600,
                }}
              >
                Primary action
              </button>
            </div>
          </div>

          <div
            className="mt-4 rounded-xl p-6"
            style={{ background: theme.colorSurfaceDk, color: theme.colorInkDk }}
          >
            <p className="text-xs opacity-60">Dark surface</p>
            <p style={{ fontFamily: theme.fontDisplay, fontSize: "1.1rem", fontWeight: 600, marginTop: 6 }}>
              Panel and sidebar background
            </p>
            <p style={{ fontFamily: theme.fontBody, marginTop: 6, opacity: 0.7, fontSize: "0.85rem" }}>
              Used by the admin panel chrome and the client sidebar.
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}

function Section({
  title,
  isDefault,
  canManage,
  resetting,
  disabled,
  onReset,
  children,
}: {
  title: string;
  isDefault: boolean;
  canManage: boolean;
  resetting: boolean;
  disabled: boolean;
  onReset: () => void;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-xl border border-white/10 bg-white/5 p-5 sm:p-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-lg font-semibold">{title}</h2>
        <div className="flex items-center gap-3">
          {isDefault ? (
            <span className="text-xs text-ink-muted">Default</span>
          ) : (
            <span className="rounded-full bg-primary-500/20 px-2 py-0.5 text-[11px] font-medium text-primary-200">
              Customised
            </span>
          )}
          <button
            type="button"
            onClick={onReset}
            disabled={!canManage || disabled || isDefault}
            className="rounded-lg border border-white/15 px-3 py-1.5 text-xs font-medium hover:bg-white/10 disabled:opacity-35"
          >
            {resetting ? "Resetting…" : "Reset to default"}
          </button>
        </div>
      </div>
      {children}
    </section>
  );
}

function Field({
  label,
  children,
  changed,
  hint,
}: {
  label: string;
  children: React.ReactNode;
  changed?: boolean;
  hint?: string;
}) {
  return (
    <label className="mt-4 block text-sm first:mt-0">
      <span className="mb-1.5 flex items-center gap-2 text-ink-muted">
        {label}
        {changed && <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-primary-400" title="Differs from default" />}
      </span>
      {children}
      {hint && <span className="mt-1.5 block text-xs text-ink-muted">{hint}</span>}
    </label>
  );
}

function ColorField({
  label,
  value,
  onChange,
  changed,
  defaultValue,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  changed: boolean;
  defaultValue: string;
}) {
  return (
    <fieldset>
      <legend className="mb-1.5 flex items-center gap-2 text-sm text-ink-muted">
        {label}
        {changed && <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-primary-400" title="Differs from default" />}
      </legend>
      <div className="flex items-center gap-2">
        <input
          aria-label={`${label} picker`}
          type="color"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="h-10 w-11 shrink-0 rounded border border-white/15 bg-transparent"
        />
        <input
          aria-label={`${label} hex value`}
          className={`${FIELD_CLASS} font-mono text-xs`}
          pattern="#[0-9A-Fa-f]{6}"
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
      </div>
      {changed && (
        <button
          type="button"
          onClick={() => onChange(defaultValue)}
          className="mt-1.5 font-mono text-[11px] text-ink-muted underline underline-offset-2 hover:text-ink"
        >
          revert to {defaultValue}
        </button>
      )}
    </fieldset>
  );
}
