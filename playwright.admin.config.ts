import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests-admin",
  fullyParallel: false,
  workers: 2,
  timeout: 45_000,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL: "http://127.0.0.1:4000",
    trace: "on-first-retry",
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "admin-desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "admin-mobile", use: { ...devices["Pixel 5"] } },
  ],
  webServer: {
    command: process.env.CI ? "npm run start:admin" : "npm run dev:admin",
    url: "http://127.0.0.1:4000/login",
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
});
