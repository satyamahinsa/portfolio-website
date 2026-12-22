// End-to-end: upload the sample photo, watch the scan, set the grams, and check privacy (the photo is never sent, nothing is kept).
import fs from "node:fs";
import path from "node:path";
import { expect, test, type Request } from "@playwright/test";

const url = "/projects/food-calorie-estimator";
// Dataset photos may not be published, so sample.jpg is ignored by git. See the README of this folder.
const sample = path.resolve("sample.jpg");
const photo = process.env.SAMPLE_PHOTO ?? (fs.existsSync(sample) ? sample : "");

/** On the live site, Cloudflare counts visits on every page. That message is short text, far too small to hold a photo. */
const isVisitCount = (r: Request) => {
  const body = r.postData() ?? "";
  return new URL(r.url()).pathname === "/cdn-cgi/rum" && body.startsWith("{") && body.length < 5000;
};

for (const [name, width, height] of [["mobile", 375, 812], ["desktop", 1280, 900]] as const) {
  test(`upload, scan, set the grams, check the total (${name})`, async ({ page }) => {
    test.skip(!photo, "no sample photo on this machine");
    const errors: string[] = [];
    const sent: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("request", (r) => r.method() === "POST" && !isVisitCount(r) && sent.push(r.url()));
    await page.setViewportSize({ width, height });
    await page.goto(url);
    await expect(page.getByRole("button", { name: "Choose a photo" })).toBeVisible();
    await page.screenshot({ path: `test-results/${name}-1-start.png`, animations: "disabled" });

    await page.getByLabel("Photo file").setInputFiles(photo);
    const total = page.getByTestId("total-kcal");
    // The photo is scanned first; the result waits for one pass of the line even when the model is quick.
    await expect(page.getByRole("img", { name: "Your photo, being scanned" })).toBeVisible();
    await page.waitForTimeout(1000);
    await expect(total).toHaveCount(0);
    await page.screenshot({ path: `test-results/${name}-1b-scanning.png` });
    await expect(total).toBeVisible({ timeout: 60_000 });
    await page.screenshot({ path: `test-results/${name}-2-result.png`, fullPage: true, animations: "disabled" });

    // Protein, fat, and carbs are visible without opening anything.
    for (const macro of ["Protein", "Fat", "Carbs"]) await expect(page.locator("dt", { hasText: macro })).toBeVisible();

    const grams = page.getByRole("spinbutton").first();
    const before = await total.textContent();
    await grams.fill("0");
    await expect(total).toHaveText("0–0");
    expect(before).not.toBe("0–0");

    // No sideways scrolling, and the photo never left the page.
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);
    expect(sent.filter((u) => !u.endsWith("/__nextjs_original-stack-frames"))).toEqual([]);
    expect(errors).toEqual([]);

    await page.reload();
    await expect(page.getByRole("button", { name: "Choose a photo" })).toBeVisible();
  });
}

test("a visitor who wants less motion gets the page without a scan and without errors", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message)); // React reports a difference between server and browser here
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(url, { waitUntil: "networkidle" });
  await expect(page.getByTestId("scan-line")).toHaveCount(0);
  await expect(page.getByText("Pizza, ").first()).toBeVisible();
  expect(errors).toEqual([]);
});
