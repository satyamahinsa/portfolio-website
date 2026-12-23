// Writes heroPoster.json: what the page's own reader finds on the poster at the top of the page. Needs the site running.
// `node hero.mjs --draw` first draws all posters of posters.html again (PNG in test-results/; convert them to WebP).
import fs from "node:fs";
import path from "node:path";
import { chromium } from "@playwright/test";
import { listen, read } from "./reader.mjs";

const site = path.resolve(import.meta.dirname, "../..");
const browser = await chromium.launch({ channel: "msedge" });
if (process.argv.includes("--draw")) {
  fs.mkdirSync("test-results", { recursive: true });
  const page = await browser.newPage({ viewport: { width: 2500, height: 2100 } });
  await page.goto(`file:///${path.resolve(import.meta.dirname, "posters.html")}`);
  for (const id of ["slot", "topup", "webinar", "casino", "job", "raffle"]) await page.locator(`#${id}`).screenshot({ path: `test-results/${id}.png` });
  await page.close();
}
const page = await browser.newPage();
await listen(page);
await page.goto(`${process.env.SITE_URL ?? "http://localhost:3010"}/projects/online-gambling-poster-classification`, { waitUntil: "networkidle" });
const { boxes, texts, p } = await read(page, fs.readFileSync(path.join(site, "public/projects/online-gambling-poster-classification/hero.webp")));
console.log(p.toFixed(4), texts.join(" "));
const four = (v) => Number(v.toFixed(4));
const out = { boxes: boxes.map((box) => box.map((corner) => corner.map(four))), p: four(p) };
fs.writeFileSync(path.join(site, "src/components/online-gambling-poster-classification/heroPoster.json"), JSON.stringify(out) + "\n");
await browser.close();
