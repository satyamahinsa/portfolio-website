import { defineConfig } from "@playwright/test";

// Needs the site (port 3000) and the API (port 7860) running. Uses the installed Edge, so no browser download.
export default defineConfig({
  testDir: ".",
  testMatch: "*.e2e.ts",
  timeout: 90_000,
  workers: 1,
  use: {
    baseURL: process.env.SITE_URL ?? "http://localhost:3000",
    channel: process.env.CI ? undefined : "msedge",
  },
});
