import { defineConfig } from "@playwright/test";
import { SITE_URL } from "./site.mjs";

// Needs the site running (see SITE_URL). Uses the installed Edge, so no browser download.
export default defineConfig({
  testDir: ".",
  testMatch: "*.e2e.ts",
  timeout: 60_000,
  workers: 1,
  use: {
    baseURL: SITE_URL,
    channel: process.env.CI ? undefined : "msedge",
    // A test pattern takes the place of a real camera.
    launchOptions: { args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"] },
  },
});
