import { defineConfig } from "@playwright/test";

// Needs the site running (port 3010). Uses the installed Edge, so no browser download.
export default defineConfig({
  testDir: ".",
  testMatch: "*.e2e.ts",
  timeout: 90_000,
  workers: 1,
  use: {
    baseURL: process.env.SITE_URL ?? "http://localhost:3010",
    channel: process.env.CI ? undefined : "msedge",
  },
});
