import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    exclude: ["node_modules", "dist", "tests/**", "tests-admin/**", "playwright-report/**"],
  },
});
