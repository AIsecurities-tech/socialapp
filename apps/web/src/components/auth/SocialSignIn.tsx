"use client";

import { useEffect, useState } from "react";

interface ProviderStatus {
  id: "google" | "facebook" | "microsoft";
  label: string;
  available: boolean;
  reason: string | null;
}

/** Brand glyphs, drawn as simple marks rather than copied logo artwork. */
const GLYPHS: Record<ProviderStatus["id"], JSX.Element> = {
  google: (
    <svg aria-hidden="true" viewBox="0 0 18 18" className="h-[18px] w-[18px]">
      <path d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.92a8.78 8.78 0 0 0 2.68-6.62Z" fill="#4285F4" />
      <path d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.92-2.26c-.81.54-1.84.86-3.04.86-2.34 0-4.32-1.58-5.02-3.7H1v2.34A9 9 0 0 0 9 18Z" fill="#34A853" />
      <path d="M3.98 10.72a5.41 5.41 0 0 1 0-3.44V4.94H1a9 9 0 0 0 0 8.12l2.98-2.34Z" fill="#FBBC05" />
      <path d="M9 3.58c1.32 0 2.5.45 3.44 1.35l2.58-2.59C13.46.89 11.43 0 9 0A9 9 0 0 0 1 4.94l2.98 2.34C4.68 5.16 6.66 3.58 9 3.58Z" fill="#EA4335" />
    </svg>
  ),
  facebook: (
    <svg aria-hidden="true" viewBox="0 0 18 18" className="h-[18px] w-[18px]">
      <path
        d="M18 9a9 9 0 1 0-10.41 8.89v-6.29H5.31V9h2.28V7.02c0-2.25 1.34-3.5 3.4-3.5.98 0 2.01.18 2.01.18v2.2h-1.13c-1.11 0-1.46.69-1.46 1.4V9h2.49l-.4 2.6h-2.09v6.29A9 9 0 0 0 18 9Z"
        fill="#1877F2"
      />
    </svg>
  ),
  microsoft: (
    <svg aria-hidden="true" viewBox="0 0 18 18" className="h-[18px] w-[18px]">
      <path d="M1 1h7.6v7.6H1z" fill="#F25022" />
      <path d="M9.4 1H17v7.6H9.4z" fill="#7FBA00" />
      <path d="M1 9.4h7.6V17H1z" fill="#00A4EF" />
      <path d="M9.4 9.4H17V17H9.4z" fill="#FFB900" />
    </svg>
  ),
};

/**
 * "Sign in with…" buttons for Google, Facebook, and Outlook.
 *
 * Availability comes from the server, which checks both that the provider's
 * credentials exist and that the sign-in callback is implemented. An unavailable
 * provider renders as a disabled button that states why, rather than a button
 * that appears to work and silently does nothing.
 */
export function SocialSignIn({ mode, plan }: { mode: "signin" | "signup"; plan?: string }) {
  const [providers, setProviders] = useState<ProviderStatus[] | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const response = await fetch("/api/auth/oauth/providers", { cache: "no-store" });
        if (!response.ok) return;
        const payload = (await response.json()) as { providers: ProviderStatus[] };
        if (active) setProviders(payload.providers);
      } catch {
        // The password form is the primary path; a failed probe must not block it.
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  async function start(provider: ProviderStatus) {
    if (!provider.available) {
      setNotice(provider.reason ?? `${provider.label} sign-in is unavailable.`);
      return;
    }
    setNotice(null);
    // A configured provider navigates to the server, which owns state and PKCE.
    window.location.assign(`/api/auth/oauth/${provider.id}/start${plan ? `?plan=${encodeURIComponent(plan)}` : ""}`);
  }

  // Placeholder rows keep the layout stable while readiness loads. The order
  // matches the server's, so the buttons do not visibly reshuffle on arrival.
  const rows =
    providers ??
    ([
      { id: "google", label: "Google" },
      { id: "microsoft", label: "Outlook" },
      { id: "facebook", label: "Facebook" },
    ] as const).map((entry) => ({ ...entry, available: false, reason: null }));

  const noneAvailable = providers !== null && providers.every((provider) => !provider.available);

  return (
    <div>
      <div className="relative my-6 flex items-center gap-3">
        <span aria-hidden="true" className="h-px flex-1 bg-ink/10" />
        <span className="text-xs text-ink-muted">or {mode === "signin" ? "sign in" : "sign up"} with</span>
        <span aria-hidden="true" className="h-px flex-1 bg-ink/10" />
      </div>

      <ul className="grid grid-cols-3 gap-2.5">
        {rows.map((provider) => (
          <li key={provider.id}>
            <button
              type="button"
              onClick={() => void start(provider)}
              aria-disabled={!provider.available}
              title={provider.available ? `Continue with ${provider.label}` : (provider.reason ?? undefined)}
              className={`flex w-full items-center justify-center gap-2 rounded-lg border px-3 py-2.5 text-sm font-medium transition-colors ${
                provider.available
                  ? "border-ink/15 bg-surface text-ink hover:border-primary-500 hover:bg-primary-50"
                  : "cursor-not-allowed border-ink/10 bg-ink/[0.03] text-ink-muted/70"
              }`}
            >
              <span className={provider.available ? "" : "opacity-40"}>{GLYPHS[provider.id]}</span>
              <span className="hidden sm:inline">{provider.label}</span>
              <span className="sr-only">
                {provider.available ? `Continue with ${provider.label}` : `${provider.label} sign-in unavailable`}
              </span>
            </button>
          </li>
        ))}
      </ul>

      {notice && (
        <p role="status" className="mt-3 rounded-lg border border-warning/30 bg-warning/10 p-3 text-xs leading-5 text-ink">
          {notice}
        </p>
      )}

      {noneAvailable && !notice && (
        <p className="mt-3 text-xs leading-5 text-ink-muted">
          Social sign-in is not enabled on this deployment yet. Use your email and password above.
        </p>
      )}
    </div>
  );
}
