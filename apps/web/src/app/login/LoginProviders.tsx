import type { OAuthProviderId } from "@/lib/oauth-providers";

export interface ConfiguredProvider {
  id: OAuthProviderId;
  label: string;
}

/** Brand glyphs, drawn as simple marks rather than copied logo artwork. */
const GLYPHS: Record<OAuthProviderId, JSX.Element> = {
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
 * Social sign-in for the login screen.
 *
 * The page passes only providers the server reports as configured, so nothing
 * unavailable is rendered. With none configured the whole block is omitted.
 * Each entry is a plain link; the server's start route owns state and PKCE.
 */
export function LoginProviders({ providers }: { providers: ConfiguredProvider[] }) {
  if (providers.length === 0) return null;
  return (
    <div>
      <div className="relative my-6 flex items-center gap-3">
        <span aria-hidden="true" className="h-px flex-1 bg-ink/10" />
        <span className="text-xs text-ink-muted">or sign in with</span>
        <span aria-hidden="true" className="h-px flex-1 bg-ink/10" />
      </div>
      <ul className={`grid gap-2.5 ${providers.length === 1 ? "grid-cols-1" : providers.length === 2 ? "grid-cols-2" : "grid-cols-3"}`}>
        {providers.map((provider) => (
          <li key={provider.id}>
            <a
              href={`/api/auth/oauth/${provider.id}/start`}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-ink/15 bg-surface px-3 py-2.5 text-sm font-medium text-ink transition-colors hover:border-primary-500 hover:bg-primary-50"
            >
              {GLYPHS[provider.id]}
              <span>Continue with {provider.label}</span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
