import type { Config } from "tailwindcss";

/**
 * Shared Tailwind preset for both apps.
 *
 * Keep this in lockstep with packages/design-system/src/tokens.css. A class is
 * only usable if the stop exists in BOTH places: the CSS variable supplies the
 * value, this file exposes the utility. Previously the ladder stopped at
 * 50/100/500/700/900, so real markup using bg-primary-600, border-primary-200
 * and text-warning-900 compiled to nothing.
 *
 * scripts/check-tokens.mjs fails the build if markup references a stop that is
 * not declared here.
 */

const withAlpha = (name: string) => `hsl(var(--${name}) / <alpha-value>)`;

/** Builds a scale object from the stops actually declared in tokens.css. */
function scale(prefix: string, stops: (number | string)[], defaultStop?: number | string) {
  const out: Record<string, string> = {};
  for (const stop of stops) out[String(stop)] = withAlpha(`${prefix}-${stop}`);
  if (defaultStop !== undefined) out.DEFAULT = withAlpha(`${prefix}-${defaultStop}`);
  return out;
}

const FULL = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];
const STATUS = [50, 100, 500, 600, 700, 800, 900];

const preset: Partial<Config> = {
  theme: {
    extend: {
      colors: {
        // Page background vs card background. Named this way historically:
        // `surface` is the page, `surface-raised` is the card that sits on it.
        surface: {
          DEFAULT: withAlpha("surface"),
          raised: withAlpha("surface-raised"),
          sunken: withAlpha("surface-sunken"),
        },
        ink: {
          DEFAULT: withAlpha("ink"),
          muted: withAlpha("ink-muted"),
          subtle: withAlpha("ink-subtle"),
        },
        primary: scale("primary", FULL, 700),
        accent: {
          ...scale("accent", FULL, 600),
          // Retained: existing markup uses `accent-dark`.
          dark: withAlpha("warning"),
        },
        neutral: scale("neutral", [0, 25, ...FULL]),
        success: { ...scale("success", STATUS), DEFAULT: withAlpha("success") },
        warning: { ...scale("warning", STATUS), DEFAULT: withAlpha("warning") },
        error: { ...scale("error", STATUS), DEFAULT: withAlpha("error") },
        info: { ...scale("info", STATUS), DEFAULT: withAlpha("info") },
        border: {
          DEFAULT: withAlpha("border"),
          strong: withAlpha("border-strong"),
        },
        ring: withAlpha("ring"),
      },
      borderColor: {
        DEFAULT: withAlpha("border"),
      },
      borderRadius: {
        DEFAULT: "calc(var(--radius-base) / 3)",
        md: "calc(var(--radius-base) * 0.67)",
        lg: "var(--radius-base)",
        xl: "calc(var(--radius-base) * 1.33)",
        "2xl": "calc(var(--radius-base) * 1.67)",
      },
      fontFamily: {
        display: ["var(--font-display)", "system-ui", "sans-serif"],
        body: ["var(--font-body)", "system-ui", "sans-serif"],
      },
      boxShadow: {
        xs: "var(--shadow-xs)",
        sm: "var(--shadow-sm)",
        md: "var(--shadow-md)",
        lg: "var(--shadow-lg)",
      },
      transitionDuration: {
        fast: "var(--dur-fast)",
        base: "var(--dur-base)",
        slow: "var(--dur-slow)",
      },
      transitionTimingFunction: {
        "ease-out-soft": "var(--ease-out)",
        "ease-in-out-soft": "var(--ease-in-out)",
      },
    },
  },
};

export default preset;