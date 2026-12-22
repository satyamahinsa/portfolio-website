// Unusual files, privacy, speed, and console errors in both modes. The site must be running at SITE_URL.
import fs from "node:fs";
import path from "node:path";
import { expect, test, type Page, type Request } from "@playwright/test";
import { PAGE, SITE_DIR } from "./site.mjs";

const evaluation = JSON.parse(fs.readFileSync(path.join(SITE_DIR, "public/models/waste-sorter/evaluation.json"), "utf8"));
const MB = 1024 * 1024;
test.describe.configure({ timeout: 90_000 }); // the largest batches take longer than the usual limit

type Upload = { name: string; mimeType: string; buffer: Buffer };

/** Pictures drawn by the browser itself, in the given format and size. */
async function pictures(page: Page, count: number, type = "image/jpeg", width = 320, height = 240, transparent = false): Promise<Upload[]> {
  const data = await page.evaluate(
    ([count, type, width, height, transparent]) =>
      Array.from({ length: count as number }, (_, i) => {
        const canvas = Object.assign(document.createElement("canvas"), { width, height });
        const ctx = canvas.getContext("2d")!;
        if (!transparent) {
          ctx.fillStyle = `hsl(${(i * 137) % 360} 60% 70%)`;
          ctx.fillRect(0, 0, width as number, height as number);
        }
        return canvas.toDataURL(type as string).split(",")[1];
      }),
    [count, type, width, height, transparent] as const,
  );
  const extension = type.split("/")[1].replace("jpeg", "jpg");
  return data.map((d, i) => ({ name: `picture-${i}.${extension}`, mimeType: type, buffer: Buffer.from(d, "base64") }));
}

async function open(page: Page) {
  await page.emulateMedia({ reducedMotion: "reduce" }); // the animations are not under test here
  await page.goto(PAGE);
  await expect(page.getByRole("button", { name: "Choose photos" })).toBeVisible();
}

const done = (page: Page) => page.getByRole("status").first();

test("t44 a batch of 55 photos sorts the first 50 and says 5 were left out", async ({ page }) => {
  await open(page);
  await page.getByLabel("Photo files").setInputFiles(await pictures(page, 55));
  await expect(page.getByText(/5 photos left out/)).toBeVisible();
  await expect(done(page)).toHaveText(/^Done: 50 photos sorted/, { timeout: 60_000 });
});

test("t45 PNG and WebP photos are sorted like JPEGs", async ({ page }) => {
  await open(page);
  const files = [...(await pictures(page, 2, "image/png")), ...(await pictures(page, 2, "image/webp"))];
  await page.getByLabel("Photo files").setInputFiles(files);
  await expect(done(page)).toHaveText(/^Done: 4 photos sorted/, { timeout: 30_000 });
  await expect(page.getByText(/couldn't be sorted/)).toHaveCount(0);
});

test("t46 the transparent part of a PNG becomes white in what the model sees", async ({ page }) => {
  await open(page);
  await page.getByLabel("Photo files").setInputFiles(await pictures(page, 1, "image/png", 300, 300, true));
  await expect(done(page)).toHaveText(/^Done: 1 photo/, { timeout: 30_000 });
  const crop = page.getByRole("region", { name: "Sorted photos" }).getByRole("img").first();
  const pixel = await crop.evaluate(async (img: HTMLImageElement) => {
    await img.decode();
    const canvas = Object.assign(document.createElement("canvas"), { width: img.naturalWidth, height: img.naturalHeight });
    const ctx = canvas.getContext("2d")!;
    ctx.drawImage(img, 0, 0);
    return [...ctx.getImageData(canvas.width >> 1, canvas.height >> 1, 1, 1).data];
  });
  expect(pixel.slice(0, 3).every((v) => v >= 250)).toBe(true);
});

test("t47 a file name with HTML in it is shown as text, never run", async ({ page }) => {
  await open(page);
  const name = `<img src=x onerror="window.pwned=1">.jpg`;
  await page.getByLabel("Photo files").setInputFiles([{ name, mimeType: "image/jpeg", buffer: Buffer.from("not a photo") }]);
  await expect(page.getByText(name, { exact: false })).toBeVisible({ timeout: 30_000 });
  expect(await page.evaluate(() => (window as never as { pwned?: number }).pwned)).toBeUndefined();
  expect(await page.locator('img[src="x"]').count()).toBe(0);
});

test("t48 an empty file and odd names fail or pass alone, without stopping the others", async ({ page }) => {
  await open(page);
  const [good, unicode] = await pictures(page, 2);
  unicode.name = `sampah 🍌 ünïcødé ${"x".repeat(200)}.jpg`;
  await page.getByLabel("Photo files").setInputFiles([{ name: "empty.jpg", mimeType: "image/jpeg", buffer: Buffer.alloc(0) }, good, unicode]);
  await expect(done(page)).toHaveText(/^Done: 2 photos sorted/, { timeout: 30_000 });
  await expect(page.getByText(/empty\.jpg: This file can't be read/)).toBeVisible();
});

test("t49 a 1 by 1 pixel photo and a 6000 by 4000 photo are both sorted", async ({ page }) => {
  await open(page);
  const [tiny] = await pictures(page, 1, "image/jpeg", 1, 1);
  const [huge] = await pictures(page, 1, "image/jpeg", 6000, 4000);
  expect(huge.buffer.length).toBeLessThan(10 * MB);
  await page.getByLabel("Photo files").setInputFiles([tiny, { ...huge, name: "huge.jpg" }]);
  await expect(done(page)).toHaveText(/^Done: 2 photos sorted/, { timeout: 60_000 });
});

test("t50 the numbers on the page come from evaluation.json", async ({ page }) => {
  await page.goto(PAGE);
  const share = `${((100 * evaluation.correct) / evaluation.photos).toFixed(1)}%`;
  const macroF1 = `${(100 * evaluation.macro_f1).toFixed(1)}%`;
  const photos = evaluation.photos.toLocaleString("en");
  await expect(page.getByText(`of ${photos} test photos in the right bin`)).toBeVisible();
  for (const value of [share, macroF1]) {
    // Once in the intro and once in "Model results".
    await expect(page.getByRole("definition").filter({ hasText: new RegExp(`^${value}$`) })).toHaveCount(2);
  }
  // textContent, because the evaluation sits in a folded section that innerText leaves out.
  const body = ((await page.locator("body").textContent()) ?? "").replace(/\s+/g, " ");
  expect(body).toContain(`it picked the right bin for ${share}`);
  for (const c of evaluation.per_class) expect(body).toContain(`${Math.round(100 * c.precision)}%`);
});

/** Cloudflare adds its visit counter to the live site. Its reports are small JSON texts about the page load. */
function isVisitCounter(r: Request, origin: string, photoNames: string[]) {
  if (r.method() === "GET") return r.url().startsWith("https://static.cloudflareinsights.com/beacon.min.js");
  const body = r.postData() ?? "";
  return r.url().startsWith(`${origin}/cdn-cgi/rum`) && body.startsWith("{") && body.length < 5000 && !photoNames.some((name) => body.includes(name));
}

test("t51 the whole visit only talks to the site itself, and every file fits Cloudflare's 25 MiB limit", async ({ page, baseURL }) => {
  const origin = new URL(baseURL!).origin;
  const elsewhere: string[] = [];
  const sizes: [string, number][] = [];
  const photoNames: string[] = [];
  page.on("request", (r) => {
    const url = r.url();
    if (isVisitCounter(r, origin, photoNames)) return;
    if (!url.startsWith(origin) && !url.startsWith("data:") && !url.startsWith("blob:")) elsewhere.push(url);
    if (r.method() !== "GET") elsewhere.push(`${r.method()} ${url}`);
  });
  page.on("response", async (r) => {
    const length = Number(r.headers()["content-length"] ?? 0) || (await r.body().catch(() => Buffer.alloc(0))).length;
    sizes.push([r.url(), length]);
  });
  await open(page);
  const photos = await pictures(page, 3);
  photoNames.push(...photos.map((photo) => photo.name));
  await page.getByLabel("Photo files").setInputFiles(photos);
  await expect(done(page)).toHaveText(/^Done: 3 photos/, { timeout: 30_000 });
  await page.getByRole("button", { name: "Throw one" }).click();
  await page.getByLabel("Photo file", { exact: true }).last().setInputFiles(photos[0]);
  await expect(page.getByRole("button", { name: /^Your photo/ })).toBeVisible();
  expect(elsewhere.filter((u) => !u.includes("__nextjs"))).toEqual([]);
  expect(sizes.filter(([, size]) => size > 25 * MB)).toEqual([]);
});

test("t52 no errors in the console while loading, sorting, and throwing", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await open(page);
  await page.getByLabel("Photo files").setInputFiles(await pictures(page, 2));
  await expect(done(page)).toHaveText(/^Done: 2 photos/, { timeout: 30_000 });
  await page.getByRole("button", { name: "Throw one" }).click();
  await page.getByLabel("Photo file", { exact: true }).last().setInputFiles((await pictures(page, 1))[0]);
  const ball = page.getByRole("button", { name: /^Your photo\. Arrow keys/ });
  await ball.focus();
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("region", { name: "Result" })).toBeVisible();
  expect(errors).toEqual([]);
});

test("t53 the space bar throws, like Enter", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Throw one" }).click();
  await page.getByLabel("Photo file", { exact: true }).last().setInputFiles((await pictures(page, 1))[0]);
  const ball = page.getByRole("button", { name: /^Your photo\. Arrow keys/ });
  await ball.focus();
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("Space");
  await expect(page.getByRole("region", { name: "Result" })).toBeVisible();
});

test("t54 performance: 30 photos, with the model download, sorted in under 30 seconds", async ({ page }) => {
  await open(page);
  const files = await pictures(page, 30, "image/jpeg", 1600, 1200);
  const began = Date.now();
  await page.getByLabel("Photo files").setInputFiles(files);
  await expect(done(page)).toHaveText(/^Done: 30 photos/, { timeout: 60_000 });
  const seconds = (Date.now() - began) / 1000;
  console.log(`30 photos of 1600 x 1200 in ${seconds.toFixed(1)} s`);
  expect(seconds).toBeLessThan(30);
});
