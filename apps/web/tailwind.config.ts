import type { Config } from "tailwindcss";
import animate from "tailwindcss-animate";
import designSystemPreset from "../../packages/design-system/tailwind.preset";

const config: Config = {
  presets: [designSystemPreset],
  darkMode: ["class"],
  content: [
    "./src/**/*.{ts,tsx}",
    "../../packages/design-system/src/**/*.{ts,tsx}",
  ],
  theme: { extend: {} },
  plugins: [animate],
};

export default config;
