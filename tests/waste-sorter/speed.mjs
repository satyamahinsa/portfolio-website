// Times the model on this device: node speed.mjs [address]
import fs from "node:fs";
import path from "node:path";
import { chromium } from "@playwright/test";
import { listenToWorker, PAGE, PARITY_DIR, SITE_URL } from "./site.mjs";

// Every fourth parity photo, so 50 photos.
const expected = JSON.parse(fs.readFileSync(`${PARITY_DIR}/expected.json`, "utf8"));
const files = expected.filter((_, i) => i % 4 === 0).map((e) => path.join(PARITY_DIR, "images", e.path));

const browser = await chromium.launch({ channel: "msedge" });
const page = await browser.newPage();
await page.emulateMedia({ reducedMotion: "reduce" });
await page.addInitScript(listenToWorker);
await page.goto(`${process.argv[2] ?? SITE_URL}${PAGE}`);
const began = Date.now();
await page.getByLabel("Photo files").setInputFiles(files);
await page.getByText(new RegExp(`^Done: ${files.length}`)).waitFor({ timeout: 200_000 });
const total = (Date.now() - began) / 1000;

// Each answer from the worker says how many milliseconds the photo took.
const times = (await page.evaluate(() => window.workerMessages.filter((data) => data.ms).map((data) => data.ms))).sort((a, b) => a - b);
const median = times[Math.floor(times.length / 2)];
console.log(`${times.length} photos in ${total.toFixed(1)} s, with the model download. One photo: median ${median.toFixed(0)} ms, slowest ${times.at(-1).toFixed(0)} ms`);
await browser.close();
