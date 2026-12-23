// End-to-end in Edge: uploaded posters, problems, and privacy (nothing of the visitor is sent).
import path from "node:path";
import { expect, test, type Page, type Request } from "@playwright/test";

const url = "/projects/online-gambling-poster-classification";
const poster = (id: string) => path.resolve(`posters/${id}.webp`);

/** On the live site, Cloudflare counts visits on every page. That message is short text, far too small to hold a poster. */
const isVisitCount = (r: Request) => new URL(r.url()).pathname === "/cdn-cgi/rum" && (r.postData() ?? "").length < 5000;

function watch(page: Page) {
  const problems: string[] = [];
  page.on("pageerror", (e) => problems.push(e.message));
  page.on("console", (m) => m.type() === "error" && problems.push(m.text()));
  page.on("request", (r) => {
    if (r.method() === "POST" && !isVisitCount(r) && !r.url().endsWith("/__nextjs_original-stack-frames")) problems.push(`sent something to ${r.url()}`);
  });
  return problems;
}
const overflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

for (const [name, width, height, colorScheme] of [["mobile", 375, 812, "light"], ["desktop", 1280, 900, "dark"]] as const) {
  test(`a poster is checked step by step (${name}, ${colorScheme})`, async ({ page }) => {
    const problems = watch(page);
    const models: string[] = [];
    page.on("request", (r) => r.url().includes("/models/") && models.push(r.url()));
    await page.emulateMedia({ colorScheme });
    await page.setViewportSize({ width, height });
    await page.goto(url);
    await page.waitForTimeout(4000);
    await page.screenshot({ path: `test-results/${name}-1-hero.png` });
    const tool = page.locator("#try");
    await tool.evaluate((e) => e.scrollIntoView());
    await page.waitForTimeout(500);
    await page.screenshot({ path: `test-results/${name}-2-empty.png` });
    expect(models).toEqual([]); // nothing is loaded before the visitor asks for it
    const chosen = page.waitForEvent("filechooser");
    await tool.getByRole("button", { name: /Upload a poster/ }).click();
    await (await chosen).setFiles(poster("casino"));
    await expect(tool.getByTestId("scan-line")).toBeVisible({ timeout: 30_000 });
    await expect(tool.getByRole("heading", { name: "Gambling ad", exact: true })).toBeVisible({ timeout: 60_000 });
    await expect(tool.getByText(/Reading it took .* on your device/)).toBeVisible();
    await page.waitForTimeout(2500);
    await expect(tool.getByTestId("stamp")).toHaveText("GAMBLING AD");
    await page.screenshot({ path: `test-results/${name}-3-answer.png` });
    await page.evaluate(async () => {
      for (let y = 0; y < document.body.scrollHeight; y += 400) {
        window.scrollTo(0, y);
        await new Promise((r) => setTimeout(r, 120));
      }
    });
    await page.waitForTimeout(800);
    await page.screenshot({ path: `test-results/${name}-4-page.png`, fullPage: true });
    expect(await overflow(page)).toBeLessThanOrEqual(0);
    expect(problems).toEqual([]);
  });
}

for (const width of [375, 1280]) {
  test(`the tool keeps its size with a poster full of text (${width} px wide)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    // A drawn poster with far more words than the lists can show at once.
    const words = "SITUS SLOT GACOR BONUS NEW MEMBER DEPOSIT MAXWIN DAFTAR SEKARANG MENANG BESAR".split(" ");
    const rows = Array.from({ length: 16 }, (_, i) => `<div>${words.slice(i % 6, (i % 6) + 5).join(" ")}</div>`).join("");
    await page.setContent(`<div id="p" style="width:800px;height:1000px;background:#102050;color:#fff;font:bold 40px/60px Arial;padding:20px;box-sizing:border-box;white-space:nowrap;overflow:hidden">${rows}</div>`);
    const full = await page.locator("#p").screenshot();
    await page.goto(url, { waitUntil: "networkidle" });
    const box = page.locator("#try > div").first();
    const size = () => box.evaluate((e) => [(e as HTMLElement).offsetWidth, (e as HTMLElement).offsetHeight]);
    const empty = await size();
    await page.getByLabel("Poster file").setInputFiles({ name: "full.png", mimeType: "image/png", buffer: full });
    await expect(page.getByRole("list", { name: "Words as they were read" })).toBeVisible({ timeout: 60_000 });
    expect(await size()).toEqual(empty);
    await expect(page.getByRole("button", { name: "Check another poster" })).toBeVisible({ timeout: 60_000 });
    await page.waitForTimeout(4500);
    expect(await size()).toEqual(empty);
    for (const name of ["Words as they were read", "Words after cleaning"]) {
      const [seen, all, at] = await page.getByRole("list", { name }).evaluate((e) => [e.clientHeight, e.scrollHeight, e.scrollTop]);
      expect(all).toBeGreaterThan(seen);
      expect(at).toBe(0);
    }
    // Everything else fits without scrolling the whole panel.
    expect(await box.locator("> div").nth(1).evaluate((e) => e.scrollHeight - e.clientHeight)).toBeLessThanOrEqual(0);
    await box.screenshot({ path: `test-results/full-${width}.png` });
  });
}

test("harmless posters pass, further posters need no download, and other files are refused", async ({ page }) => {
  const problems = watch(page);
  await page.goto(url);
  await page.getByLabel("Poster file").setInputFiles(poster("webinar"));
  await expect(page.getByText(/Getting the models/)).toBeVisible();
  await expect(page.getByRole("heading", { name: "Not a gambling ad" })).toBeVisible({ timeout: 80_000 });
  const again: string[] = [];
  page.on("request", (r) => r.url().includes("/models/") && again.push(r.url()));
  for (const id of ["topup", "job", "raffle"]) {
    const chosen = page.waitForEvent("filechooser");
    await page.getByRole("button", { name: "Check another poster" }).click();
    await (await chosen).setFiles(poster(id));
    await expect(page.getByRole("heading", { name: "Not a gambling ad" })).toHaveCount(0);
    await expect(page.getByRole("heading", { name: "Not a gambling ad" })).toBeVisible({ timeout: 60_000 });
  }
  expect(again).toEqual([]);
  await page.getByLabel("Poster file").setInputFiles({ name: "notes.txt", mimeType: "image/png", buffer: Buffer.from("not an image") });
  await expect(page.getByRole("alert").filter({ hasText: "isn't an image" })).toBeVisible();
  await expect(page.getByRole("button", { name: /Upload a poster/ })).toBeVisible();
  expect(problems.filter((p) => !p.includes("ERR_FILE_NOT_FOUND") && !p.includes("blob:"))).toEqual([]);
});

test("a browser without a graphics card for pages still gets an answer", async ({ page }) => {
  await page.addInitScript(() => delete (WebAssembly as { Suspending?: unknown }).Suspending);
  // Workers don't run init scripts, so hide the feature in the worker's own code.
  await page.route(/_next\/static\/.*\.js/, async (route) => {
    const answer = await route.fetch();
    await route.fulfill({ response: answer, body: (await answer.text()).replaceAll('"Suspending" in WebAssembly', "false").replaceAll('"Suspending"in WebAssembly', "false") });
  });
  const runtimes: string[] = [];
  page.on("response", (r) => r.url().includes(".wasm") && runtimes.push(r.url()));
  await page.goto(url);
  await page.getByLabel("Poster file").setInputFiles(poster("topup"));
  await expect(page.getByRole("heading", { name: "Not a gambling ad" })).toBeVisible({ timeout: 85_000 });
  console.log("without WebGPU:", await page.getByText(/Reading it took/).textContent());
  expect(runtimes.join()).not.toContain("jspi");
});

test("a visitor who wants less motion sees no scan line", async ({ page }) => {
  const problems = watch(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(url, { waitUntil: "networkidle" });
  await expect(page.getByTestId("stamp")).toBeVisible();
  await expect(page.getByTestId("scan-line")).toHaveCount(0);
  expect(problems).toEqual([]);
});

test("the old address leads to the page", async ({ page }) => {
  await page.goto("/projects/online-gambling-ad-detection");
  expect(new URL(page.url()).pathname).toBe(url);
});
