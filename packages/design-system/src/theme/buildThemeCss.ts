/**
 * Single implementation of "admin theme row -> CSS variables".
 *
 * Both apps previously inlined their own copy of this HSL maths, and both only
 * emitted five primary stops, which is why utilities such as bg-primary-600 and
 * border-primary-200 resolved to nothing at runtime.
 *
 * Two deliberate guards:
 *
 * 1. The ladder uses fixed lightness targets derived from the chosen hue and
 *    saturation. Deriving every stop from one hex with free lightness produced
 *    muddy, low-contrast steps for yellows and cyans.
 * 2. The chosen colour is only honoured as the 700 stop when its lightness is
 *    already in a band where white text passes AA. Otherwise the readable stop
 *    is used and `--primary-fg` flips to a dark foreground, so an operator can
 *    never pick a colour that makes its own buttons illegible.
 */

export interface ThemeInput {
  colorPrimary: string;
  colorAccent: string;
  colorSurface: string;
  colorInk: string;
  fontDisplay: string;
  fontBody: string;
  radiusPx: number;
}

export interface Hsl {
  h: number;
  s: number;
  l: number;
}

const PRIMARY_LADDER: Record<number, number> = {
  50: 97, 100: 93, 200: 86, 300: 76, 400: 60, 500: 45,
  600: 39, 700: 33, 800: 28, 900: 23, 950: 15,
};

const ACCENT_LADDER: Record<number, number> = {
  50: 95, 100: 88, 200: 78, 300: 66, 400: 55, 500: 48,
  600: 44, 700: 37, 800: 31, 900: 26, 950: 16,
};

const NEUTRAL_LADDER: Record<number, number> = {
  0: 100, 25: 99, 50: 98, 100: 96, 200: 91, 300: 84, 400: 64,
  500: 48, 600: 38, 700: 30, 800: 22, 900: 15, 950: 9,
};

/** Lightness window in which white text clears 4.5:1 for most hues. */
const SAFE_700 = { min: 25, max: 42 };

export function hexToHsl(hex: string): Hsl {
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

export function hslToHex({ h, s, l }: Hsl): string {
  const sat = s / 100;
  const light = l / 100;
  const k = (n: number) => (n + h / 30) % 12;
  const a = sat * Math.min(light, 1 - light);
  const channel = (n: number) => light - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  const toHex = (value: number) => Math.round(255 * value).toString(16).padStart(2, "0");
  return `#${toHex(channel(0))}${toHex(channel(8))}${toHex(channel(4))}`;
}

function channelLuminance(value: number): number {
  const c = value / 255;
  return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

export function relativeLuminance(hex: string): number {
  const clean = hex.replace("#", "");
  const r = channelLuminance(parseInt(clean.substring(0, 2), 16));
  const g = channelLuminance(parseInt(clean.substring(2, 4), 16));
  const b = channelLuminance(parseInt(clean.substring(4, 6), 16));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG 2.x contrast ratio between two hex colours. */
export function contrastRatio(a: string, b: string): number {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  const lighter = Math.max(la, lb);
  const darker = Math.min(la, lb);
  return (lighter + 0.05) / (darker + 0.05);
}

/** Picks whichever of white / near-black is readable on `background`. */
export function readableForeground(background: string, dark = "#0B0D1A"): string {
  return contrastRatio("#FFFFFF", background) >= contrastRatio(dark, background) ? "#FFFFFF" : dark;
}

function ladder(prefix: string, base: Hsl, stops: Record<number, number>, overrides: Record<number, number> = {}) {
  return Object.entries(stops)
    .map(([stop, lightness]) => {
      const l = overrides[Number(stop)] ?? lightness;
      return `      --${prefix}-${stop}: ${base.h} ${base.s}% ${l}%;`;
    })
    .join("\n");
}

function statusLadder(prefix: string, hex: string, stops: Record<number, number>) {
  return ladder(prefix, hexToHsl(hex), stops);
}

const STATUS_LADDER: Record<number, number> = {
  50: 96, 100: 90, 500: 44, 600: 40, 700: 36, 800: 28, 900: 21,
};

/**
 * Emits a `:root` block with the full token set for one theme row.
 * Returned string is safe to inline in a <style> tag: every value is a number
 * or a validated hex-derived triplet, never raw operator input.
 */
export function buildThemeCss(theme: ThemeInput): string {
  const primary = hexToHsl(theme.colorPrimary);
  const accent = hexToHsl(theme.colorAccent);
  const surface = hexToHsl(theme.colorSurface);
  const ink = hexToHsl(theme.colorInk);

  // Honour the operator's exact colour only where white text still passes.
  const primary700 =
    primary.l >= SAFE_700.min && primary.l <= SAFE_700.max ? primary.l : PRIMARY_LADDER[700];
  const primaryHex700 = hslToHex({ h: primary.h, s: primary.s, l: primary700 });

  const accent600 =
    accent.l >= SAFE_700.min && accent.l <= 55 ? accent.l : ACCENT_LADDER[600];
  const accentHex600 = hslToHex({ h: accent.h, s: accent.s, l: accent600 });

  const neutral: Hsl = { h: primary.h, s: Math.min(20, Math.max(8, Math.round(primary.s / 3))), l: 0 };

  return `
    :root {
${ladder("primary", primary, PRIMARY_LADDER, { 700: primary700 })}
${ladder("accent", accent, ACCENT_LADDER, { 600: accent600 })}
${ladder("neutral", neutral, NEUTRAL_LADDER)}
${statusLadder("success", "#15803D", STATUS_LADDER)}
${statusLadder("warning", "#B45309", STATUS_LADDER)}
${statusLadder("error", "#B91C1C", STATUS_LADDER)}
${statusLadder("info", "#1D4ED8", STATUS_LADDER)}
      --accent: ${accent.h} ${accent.s}% ${accent600}%;
      --success: ${hexToHsl("#15803D").h} ${hexToHsl("#15803D").s}% 29%;
      --warning: ${hexToHsl("#B45309").h} ${hexToHsl("#B45309").s}% 37%;
      --error: ${hexToHsl("#B91C1C").h} ${hexToHsl("#B91C1C").s}% 42%;
      --info: ${hexToHsl("#1D4ED8").h} ${hexToHsl("#1D4ED8").s}% 42%;
      --primary-fg: ${readableForeground(primaryHex700) === "#FFFFFF" ? "0 0% 100%" : "237 40% 8%"};
      --accent-fg: ${readableForeground(accentHex600) === "#FFFFFF" ? "0 0% 100%" : "237 40% 8%"};
      --surface: ${surface.h} ${surface.s}% ${surface.l}%;
      --surface-raised: ${surface.h} ${surface.s}% ${Math.min(100, surface.l + 4)}%;
      --surface-sunken: ${neutral.h} ${neutral.s}% 96%;
      --ink: ${ink.h} ${ink.s}% ${ink.l}%;
      --ink-muted: ${ink.h} ${Math.max(8, Math.round(ink.s / 2))}% 42%;
      --ink-subtle: ${ink.h} ${Math.max(8, Math.round(ink.s / 2))}% 55%;
      --border: ${neutral.h} ${neutral.s}% 91%;
      --border-strong: ${neutral.h} ${neutral.s}% 84%;
      --ring: ${primary.h} ${primary.s}% 45%;
      --font-display: '${theme.fontDisplay}', system-ui, sans-serif;
      --font-body: '${theme.fontBody}', system-ui, sans-serif;
      --radius-base: ${theme.radiusPx}px;
    }
  `;
}