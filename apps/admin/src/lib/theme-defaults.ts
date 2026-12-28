/**
 * The shipped theme defaults.
 *
 * Kept in step with `apps/web/src/theme-constants.ts`, which the public app uses
 * when no ThemeSetting row exists or the database is unreachable. Resetting here
 * writes these values back, so the admin panel and a fresh install agree.
 */
export const DEFAULT_THEME = {
  colorPrimary: "#2D3079",
  colorAccent: "#D97706",
  colorSurface: "#F8FAFC",
  colorSurfaceDk: "#11132F",
  colorInk: "#17182E",
  colorInkDk: "#F8FAFC",
  fontDisplay: "Sora",
  fontBody: "Inter",
  radiusPx: 12,
  logoUrl: null as string | null,
  faviconEmoji: "✦",
  siteName: "SocialApp",
  tagline: "Brand-aware content, reviewed by you.",
} as const;

/** Which fields each reset scope restores, so a reset is never broader than asked. */
export const RESET_SCOPES = {
  all: [
    "colorPrimary", "colorAccent", "colorSurface", "colorSurfaceDk", "colorInk", "colorInkDk",
    "fontDisplay", "fontBody", "radiusPx", "logoUrl", "faviconEmoji", "siteName", "tagline",
  ],
  colors: ["colorPrimary", "colorAccent", "colorSurface", "colorSurfaceDk", "colorInk", "colorInkDk"],
  fonts: ["fontDisplay", "fontBody"],
  shape: ["radiusPx"],
  identity: ["logoUrl", "faviconEmoji", "siteName", "tagline"],
} as const;

export type ResetScope = keyof typeof RESET_SCOPES;

/** Builds the patch that restores one scope to its shipped default. */
export function defaultsForScope(scope: ResetScope): Record<string, string | number | null> {
  const fields = RESET_SCOPES[scope];
  return Object.fromEntries(
    fields.map((field) => [field, DEFAULT_THEME[field as keyof typeof DEFAULT_THEME]])
  ) as Record<string, string | number | null>;
}
