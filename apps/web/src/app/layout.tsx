import type { Metadata } from "next";
import { cache } from "react";
import "./globals.css";
import { prisma } from "@socialapp/db";
import { DEFAULT_THEME } from "../theme-constants";
import { buildThemeCss } from "@socialapp/design-system/src/theme/buildThemeCss";
import { MOTION_PREPAINT_SCRIPT } from "@/components/landing/motion-prepaint";

const DISPLAY_FONTS = new Set(["Fraunces", "Playfair Display", "Space Grotesk", "Sora", "DM Serif Display", "Cormorant"]);
const BODY_FONTS = new Set(["Inter", "DM Sans", "Poppins", "Sora", "Work Sans", "Manrope"]);

/**
 * Loads the active theme once per request.
 *
 * `generateMetadata` and `RootLayout` both need it, and without `cache()` that
 * was two identical database round trips on every single page view.
 */
const getTheme = cache(async () => {
  if (!process.env.DATABASE_URL) return DEFAULT_THEME;
  try {
    return (await prisma.themeSetting.findUnique({ where: { id: "active" } })) ?? DEFAULT_THEME;
  } catch {
    return DEFAULT_THEME;
  }
});

export async function generateMetadata(): Promise<Metadata> {
  const theme = await getTheme();
  const origin = process.env.WEB_APP_ORIGIN || "http://localhost:3000";
  return {
    metadataBase: new URL(origin),
    title: `${theme.siteName} — ${theme.tagline}`,
    description: theme.tagline,
    alternates: {
      canonical: "/",
    },
    openGraph: {
      type: "website",
      url: "/",
      title: `${theme.siteName} — ${theme.tagline}`,
      description: theme.tagline,
      siteName: theme.siteName,
      images: [
        {
          url: "/og-image.png",
          width: 1200,
          height: 630,
          alt: theme.siteName,
        }
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: `${theme.siteName} — ${theme.tagline}`,
      description: theme.tagline,
      images: ["/twitter-image.png"],
    },
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const theme = await getTheme();
  const legacyTheme = theme.colorPrimary.toLowerCase() === "#10b981" && theme.colorAccent.toLowerCase() === "#10b981";
  const primaryHex = safeHex(legacyTheme ? DEFAULT_THEME.colorPrimary : theme.colorPrimary, DEFAULT_THEME.colorPrimary);
  const accentHex = safeHex(legacyTheme ? DEFAULT_THEME.colorAccent : theme.colorAccent, DEFAULT_THEME.colorAccent);
  const surfaceHex = safeHex(legacyTheme ? DEFAULT_THEME.colorSurface : theme.colorSurface, DEFAULT_THEME.colorSurface);
  const inkHex = safeHex(legacyTheme ? DEFAULT_THEME.colorInk : theme.colorInk, DEFAULT_THEME.colorInk);
  const displayFont = legacyTheme ? DEFAULT_THEME.fontDisplay : safeFont(theme.fontDisplay, DISPLAY_FONTS, DEFAULT_THEME.fontDisplay);
  const bodyFont = safeFont(theme.fontBody, BODY_FONTS, DEFAULT_THEME.fontBody);
  const radius = Number.isInteger(theme.radiusPx) && theme.radiusPx >= 4 && theme.radiusPx <= 24 ? theme.radiusPx : DEFAULT_THEME.radiusPx;

  // One implementation, shared with the admin app. Emits the complete 50..950
  // ladder plus semantic tokens; the previous inline version emitted only five
  // primary stops, so utilities like bg-primary-600 silently did nothing.
  const themeVars = buildThemeCss({
    colorPrimary: primaryHex,
    colorAccent: accentHex,
    colorSurface: surfaceHex,
    colorInk: inkHex,
    fontDisplay: displayFont,
    fontBody: bodyFont,
    radiusPx: radius,
  });

  return (
    <html lang="en">
      <head>
        {/* Theme variables are inlined first so first paint uses the real palette
            rather than flashing the token defaults. */}
        <style dangerouslySetInnerHTML={{ __html: themeVars }} />
        {/* Applies a stored Pause motion choice before first paint on every page
            (see motion-prepaint.ts). It only appends a <style> to <head>, which
            React does not hydrate, so it causes no hydration mismatch. */}
        <script dangerouslySetInnerHTML={{ __html: MOTION_PREPAINT_SCRIPT }} />

        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="stylesheet" href={fontLink(displayFont, bodyFont)} />
        <link
          rel="icon"
          href={`data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" font-size="80"><text y="75">${theme.faviconEmoji}</text></svg>`)}`}
        />
      </head>
      <body className="font-body antialiased">{children}</body>
    </html>
  );
}

function safeHex(value: string, fallback: string): string {
  return /^#[0-9a-fA-F]{6}$/.test(value) ? value : fallback;
}

function safeFont(value: string, allowed: Set<string>, fallback: string): string {
  return allowed.has(value) ? value : fallback;
}

function fontLink(...families: string[]) {
  const unique = Array.from(new Set(families));
  const query = unique.map((family) => `family=${encodeURIComponent(family).replace(/%20/g, "+")}:wght@400;500;600;700`).join("&");
  return `https://fonts.googleapis.com/css2?${query}&display=swap`;
}

function hexToHslString(hex: string, overrideLightness?: number): string {
  const { h, s, l } = hexToHslParts(hex);
  return `${h} ${s}% ${overrideLightness ?? l}%`;
}

function lighten(hex: string): string {
  const { h, s, l } = hexToHslParts(hex);
  return hslToHex(h, s, Math.min(100, l + 4));
}

function hexToHslParts(hex: string) {
  const clean = hex.replace("#", "");
  const red = parseInt(clean.substring(0, 2), 16) / 255;
  const green = parseInt(clean.substring(2, 4), 16) / 255;
  const blue = parseInt(clean.substring(4, 6), 16) / 255;
  const max = Math.max(red, green, blue);
  const min = Math.min(red, green, blue);
  let hue = 0;
  let saturation = 0;
  const lightness = (max + min) / 2;

  if (max !== min) {
    const delta = max - min;
    saturation = lightness > 0.5 ? delta / (2 - max - min) : delta / (max + min);
    if (max === red) hue = (green - blue) / delta + (green < blue ? 6 : 0);
    if (max === green) hue = (blue - red) / delta + 2;
    if (max === blue) hue = (red - green) / delta + 4;
    hue *= 60;
  }

  return { h: Math.round(hue), s: Math.round(saturation * 100), l: Math.round(lightness * 100) };
}

function hslToHex(hue: number, saturation: number, lightness: number): string {
  const s = saturation / 100;
  const l = lightness / 100;
  const k = (n: number) => (n + hue / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const channel = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  const toHex = (value: number) => Math.round(255 * value).toString(16).padStart(2, "0");
  return `#${toHex(channel(0))}${toHex(channel(8))}${toHex(channel(4))}`;
}
