// Where the tests find the site and the photos, shared by the configs, the tests, and the scripts.
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));

/** Root folder of this repository. */
export const SITE_DIR = path.resolve(here, "../..");

/** 200 validation photos with Python's answers, from stage4_outputs.zip. Not in git; set PARITY_DIR if they are elsewhere. */
export const PARITY_DIR = path.resolve(process.env.PARITY_DIR ?? path.join(here, "parity"));

/** Address of the running site. Set SITE_URL to test a production build or the live site. */
export const SITE_URL = process.env.SITE_URL ?? "http://localhost:3000";

/** The Waste Sorter page, relative to SITE_URL. */
export const PAGE = "/projects/waste-sorter";

/**
 * Runs in the page before its own scripts (pass it to page.addInitScript) and keeps every message
 * that the page's Web Worker sends in window.workerMessages.
 */
export function listenToWorker() {
  const messages = (window.workerMessages = []);
  const Original = window.Worker;
  window.Worker = class extends Original {
    constructor(...args) {
      super(...args);
      this.addEventListener("message", ({ data }) => messages.push(data));
    }
  };
}
