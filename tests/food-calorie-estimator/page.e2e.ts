// End-to-end: upload the sample photo, watch the scan, set the grams, and check privacy (one request, nothing kept).
import fs from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";

const url = "/projects/food-calorie-estimator";
// Dataset photos may not be published, so sample.jpg is ignored by git. See the README of this folder.
const sample = path.resolve("sample.jpg");
const photo = process.env.SAMPLE_PHOTO ?? (fs.existsSync(sample) ? sample : "");

for (const [name, width, height] of [["mobile", 375, 812], ["desktop", 1280, 900]] as const) {
  test(`upload, scan, set the grams, check the total (${name})`, async ({ page }) => {
    test.skip(!photo, "no sample photo on this machine");
    const errors: string[] = [];
    const sent: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("request", (r) => r.method() === "POST" && sent.push(new URL(r.url()).pathname));
    await page.setViewportSize({ width, height });
    await page.goto(url);
    await expect(page.getByRole("button", { name: "Choose a photo" })).toBeVisible();
    await page.screenshot({ path: `test-results/${name}-1-start.png`, animations: "disabled" });

    await page.getByLabel("Photo file").setInputFiles(photo);
    const total = page.getByTestId("total-kcal");
    // The photo is scanned first; the result waits for one pass of the line even when the server is quick.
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

    // No sideways scrolling, and the photo only went to the estimator.
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);
    expect(sent.filter((p) => p !== "/__nextjs_original-stack-frames")).toEqual(["/api/analyze"]);
    expect(errors).toEqual([]);

    await page.reload();
    await expect(page.getByRole("button", { name: "Choose a photo" })).toBeVisible();
  });
}
