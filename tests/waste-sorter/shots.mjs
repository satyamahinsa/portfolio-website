// Takes screenshots of both modes for a visual check: node shots.mjs <output folder>
import fs from "node:fs";
import { chromium } from "@playwright/test";
import { PAGE, PARITY_DIR, SITE_URL } from "./site.mjs";

const out = process.argv[2] ?? "test-results";
const browser = await chromium.launch({ channel: "msedge" });
const photos = JSON.parse(fs.readFileSync(`${PARITY_DIR}/expected.json`, "utf8")).map((e) => `${PARITY_DIR}/images/${e.path}`);
const batch = photos.filter((_, i) => i % 17 === 3).slice(0, 12);

for (const [name, width, height, colorScheme] of [["desktop", 1280, 900, "light"], ["dark", 1280, 900, "dark"], ["phone", 375, 760, "light"]]) {
  const page = await browser.newPage({ viewport: { width, height }, colorScheme, deviceScaleFactor: name === "phone" ? 2 : 1, hasTouch: name === "phone" });
  await page.goto(`${SITE_URL}${PAGE}`);
  await page.waitForTimeout(1500);
  const shot = (step, full = false) => page.screenshot({ path: `${out}/${name}-${step}.png`, fullPage: full });
  await shot("1-start");
  const stage = page.getByRole("region", { name: "Try it" });
  await page.getByLabel("Photo files").setInputFiles(batch);
  await stage.evaluate((el) => scrollTo(0, el.getBoundingClientRect().top + scrollY - 20));
  await page.waitForTimeout(2600);
  await shot("2-sorting");
  await page.getByText(/^Done: 12/).waitFor({ timeout: 30000 });
  await page.waitForTimeout(500);
  await shot("3-sorted");
  await page.getByRole("button", { name: "Throw one" }).click();
  await page.getByLabel("Photo file", { exact: true }).last().setInputFiles(photos[150]);
  const ball = page.getByRole("button", { name: /^Your photo/ });
  await ball.waitFor();
  await page.getByRole("list", { name: "Bins" }).last().evaluate((el) => scrollTo(0, el.getBoundingClientRect().top + scrollY - 260));
  await page.waitForTimeout(700);
  const b = await ball.boundingBox(), x = b.x + b.width / 2, y = b.y + b.height / 2;
  await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x - 10, y + (name === "phone" ? 80 : 90), { steps: 5 });
  await shot("4-aiming");
  await page.mouse.up(); await page.waitForTimeout(650); await shot("5-flying"); await page.waitForTimeout(1200);
  await shot("6-landed");
  await page.waitForTimeout(300);
  const result = page.getByRole("region", { name: "Result" });
  if (await result.count()) await result.screenshot({ path: `${out}/${name}-7-result.png` });
  await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 400) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 120)); } });
  await page.waitForTimeout(900);
  await shot("8-page", true);
  await page.close();
}
await browser.close();
