// Both modes in a real browser: uploads, the camera, the animations, the throw, and phones.
import fs from "node:fs";
import path from "node:path";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { PAGE, PARITY_DIR } from "./site.mjs";

const HEIGHT = 560; // of the court on a desktop
// Aiming with the keyboard: each arrow press moves the pull 2 pixels, and 6 presses move the throw one bin over.
const PULL_PER_PRESS = 2;
const PRESSES_PER_BIN = 6;
const MIDDLE_BIN = 2; // of the five bins, counted from 0

type Upload = { name: string; mimeType: string; buffer: Buffer };
/** What the flyer test records on every frame. */
type Frame = { count: number; hidden: boolean; flyers: number; text: string };

/** Real JPEGs with different colors, drawn by the browser itself. */
async function photos(page: Page, count: number, width = 640, height = 480): Promise<Upload[]> {
  const encoded = await page.evaluate(
    ([count, width, height]) =>
      Array.from({ length: count }, (_, i) => {
        const canvas = Object.assign(document.createElement("canvas"), { width, height });
        const ctx = canvas.getContext("2d")!;
        ctx.fillStyle = `hsl(${(i * 137) % 360} 60% 75%)`;
        ctx.fillRect(0, 0, width, height);
        ctx.fillStyle = `hsl(${(i * 137 + 180) % 360} 60% 40%)`;
        ctx.fillRect(width / 2 - 60 - i, height / 2 - 100, 120 + i * 2, 200);
        return canvas.toDataURL("image/jpeg").split(",")[1];
      }),
    [count, width, height],
  );
  return encoded.map((data, i) => ({ name: `photo-${i}.jpg`, mimeType: "image/jpeg", buffer: Buffer.from(data, "base64") }));
}

/** Waits until an element stops moving, for example after smooth scrolling. */
async function settled(target: Locator) {
  let last = NaN;
  await expect.poll(async () => {
    const top = (await target.boundingBox())!.y;
    const still = top === last;
    last = top;
    return still;
  }).toBe(true);
}

const open = async (page: Page) => {
  await page.goto(PAGE);
  await expect(page.getByRole("button", { name: "Choose photos" })).toBeVisible();
};

/** Opens Throw Mode with one photo and returns a function that pulls the photo and lets go. */
async function ready(page: Page) {
  await open(page);
  const [photo] = await photos(page, 1);
  await page.getByRole("button", { name: "Throw one" }).click();
  await page.getByLabel("Photo file", { exact: true }).last().setInputFiles(photo);
  const ball = page.getByRole("button", { name: /^Your photo\. Arrow keys/ });
  // The first photo waits for the model, which takes longer on a busy computer.
  await expect(ball).toBeVisible({ timeout: 15_000 });
  await ball.scrollIntoViewIfNeeded();
  await settled(ball);
  const hold = async (dx: number, dy: number) => {
    const box = (await ball.boundingBox())!;
    const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + dx, y + dy, { steps: 8 });
  };
  return { ball, hold, pull: async (dx: number, dy: number) => (await hold(dx, dy), page.mouse.up()) };
}

const binNames = (page: Page) => page.getByRole("list", { name: "Bins" }).last().getByRole("listitem").allInnerTexts();
const lower = (name: string) => name.trim().toLowerCase();

test("sorts 50 photos, skips broken files, and sends nothing over the network", async ({ page }) => {
  await open(page);
  const errors: string[] = [];
  const sent: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("request", (r) => r.method() !== "GET" && !r.url().includes("__nextjs") && sent.push(`${r.method()} ${r.url()}`));

  const files = [
    ...(await photos(page, 46)),
    { name: "broken.jpg", mimeType: "image/jpeg", buffer: Buffer.from("not a photo") },
    { name: "notes.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF") },
    { name: "IMG_1.HEIC", mimeType: "image/heic", buffer: Buffer.from("x") },
    { name: "huge.png", mimeType: "image/png", buffer: Buffer.alloc(10 * 1024 * 1024 + 1) },
    ...(await photos(page, 3)),
  ];
  const began = Date.now();
  await page.getByLabel("Photo files").setInputFiles(files);
  await expect(page.getByText("3 photos left out")).toBeVisible();
  await expect(page.getByRole("status").first()).toHaveText(/^Done: 46 photos sorted/, { timeout: 40_000 });
  console.log(`50 files took ${((Date.now() - began) / 1000).toFixed(1)} s`);

  await expect(page.getByText("4 photos couldn't be sorted")).toBeVisible();
  await expect(page.getByText(/broken\.jpg: This file can't be read/)).toBeVisible();
  await expect(page.getByText(/IMG_1\.HEIC: HEIC photos/)).toBeVisible();
  const counts = await page.getByRole("list", { name: "Bins" }).first().getByRole("button").evaluateAll((all) => all.map((b) => parseInt(b.getAttribute("aria-label")!.split(", ")[1])));
  expect(counts).toHaveLength(11);
  expect(counts.reduce((a, b) => a + b)).toBe(46);
  expect(sent).toEqual([]);
  expect(errors).toEqual([]);
});

test("fetches the model with the first photo, once, and recovers from a failed download", async ({ page }) => {
  let fetched = 0;
  let broken = true;
  await page.route("**/model.onnx*", (route) => (fetched++, broken ? route.abort() : route.continue()));
  await open(page);
  await page.waitForTimeout(500); // on purpose: nothing may be fetched during this time
  expect(fetched).toBe(0); // a visitor who only looks around downloads nothing

  await page.getByRole("button", { name: "Throw one" }).click();
  const [photo, another] = await photos(page, 2);
  const input = page.getByLabel("Photo file", { exact: true }).last();
  await input.setInputFiles(photo);
  await expect(page.getByText("The model couldn't be loaded. Check your connection and try again.")).toBeVisible();

  broken = false;
  await input.setInputFiles(photo);
  await expect(page.getByRole("button", { name: /^Your photo/ })).toBeVisible();
  await page.getByLabel("Photo file", { exact: true }).last().setInputFiles(another);
  await expect(page.getByRole("button", { name: /^Your photo/ })).toBeVisible();
  expect(fetched).toBe(2);
});

test("a bin only counts a photo that is completely inside", async ({ page }) => {
  await open(page);
  // Looks at every frame: where the moving photo is, and what the bins say.
  await page.evaluate(() => {
    const seen: Frame[] = ((window as never as { seen: Frame[] }).seen = []);
    const look = () => {
      const bins = [...document.querySelectorAll<HTMLElement>('ul[aria-label="Bins"] button')];
      const count = bins.reduce((sum, b) => sum + parseInt(b.getAttribute("aria-label")!.split(", ")[1]), 0);
      const flyer = document.querySelector<HTMLElement>("[data-flyer]");
      const photo = flyer?.querySelector("img")!.getBoundingClientRect();
      // Inside means within the front of a bin, with one pixel of rounding at the top and bottom.
      const within = (b: DOMRect) => photo!.left >= b.left && photo!.right <= b.right && photo!.top >= b.top - 1 && photo!.bottom <= b.bottom + 1;
      const fronts = bins.map((b) => b.querySelector("[data-front]")!.getBoundingClientRect());
      const inside = photo && fronts.some(within);
      const flyers = document.querySelectorAll("[data-flyer]").length;
      seen.push({ count, hidden: !!inside && flyer!.style.zIndex === "5", flyers, text: flyer?.textContent ?? "" });
      requestAnimationFrame(look);
    };
    look();
  });
  await page.getByLabel("Photo files").setInputFiles(await photos(page, 1));
  await expect(page.getByRole("status").first()).toHaveText(/^Done: 1 photo/, { timeout: 15_000 });
  const seen = await page.evaluate(() => (window as never as { seen: Frame[] }).seen);
  expect(seen.map((s) => s.text).join("")).toBe(""); // only the photo flies, not the answer
  const change = seen.findIndex((s) => s.count === 1);
  expect(seen[change].flyers).toBe(0);
  expect(seen[change - 1]).toMatchObject({ count: 0, hidden: true, flyers: 1 });
  expect(seen.slice(0, change).filter((s) => s.flyers && !s.hidden).length).toBeGreaterThan(20);
});

test("the sorted photos can be viewed per bin, but not moved", async ({ page }) => {
  await open(page);
  await page.getByLabel("Photo files").setInputFiles(await photos(page, 4));
  await page.getByRole("button", { name: "Skip animation" }).click();
  await expect(page.getByRole("status").first()).toHaveText(/^Done: 4 photos/, { timeout: 15_000 });
  const sorted = page.getByRole("region", { name: "Sorted photos" });
  await expect(sorted.getByRole("listitem")).toHaveCount(4);
  await expect(sorted.getByRole("combobox")).toHaveCount(0);

  const bin = page.getByRole("list", { name: "Bins" }).first().locator("button:enabled").first();
  const [name, inside] = (await bin.getAttribute("aria-label"))!.split(", ");
  await bin.click();
  await expect(page.getByRole("heading", { name: `In the ${lower(name)} bin` })).toBeVisible();
  await expect(sorted.getByRole("listitem")).toHaveCount(parseInt(inside));

  // Switching modes keeps the batch; starting over clears it.
  await page.getByRole("button", { name: "Throw one" }).click();
  await page.getByRole("button", { name: "Sort a batch" }).click();
  await expect(sorted).toBeVisible();
  await page.getByRole("button", { name: "Start over" }).click();
  await expect(page.getByRole("button", { name: "Choose photos" })).toBeVisible();
});

test.describe("the camera", () => {
  // Edge plays a test pattern instead of using a real camera. Remembers every track, to see that it is switched off.
  test.beforeEach(({ page }) =>
    page.addInitScript(() => {
      const tracks: MediaStreamTrack[] = ((window as never as { tracks: object[] }).tracks = []) as never;
      const original = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
      navigator.mediaDevices.getUserMedia = async (wish) => {
        const stream = await original(wish);
        tracks.push(...stream.getTracks());
        return stream;
      };
    }),
  );
  const running = (page: Page) => page.evaluate(() => (window as never as { tracks: MediaStreamTrack[] }).tracks.filter((t) => t.readyState === "live").length);

  test("collects several photos for a batch", async ({ page }) => {
    await open(page);
    await page.getByRole("button", { name: "Take photos" }).click();
    const camera = page.getByRole("dialog", { name: "Camera" });
    const shutter = camera.getByRole("button", { name: "Take photo" });
    await expect(shutter).toBeFocused();
    await expect(camera.getByRole("button", { name: /^Sort/ })).toBeDisabled();
    expect(await running(page)).toBe(1);
    for (let i = 1; i <= 3; i++) {
      await shutter.click();
      await expect(camera.getByRole("listitem")).toHaveCount(i);
    }
    await camera.getByRole("button", { name: "Remove photo 2" }).click();
    await camera.getByRole("button", { name: "Sort 2 photos" }).click();
    await expect(camera).toHaveCount(0);
    expect(await running(page)).toBe(0);
    await expect(page.getByRole("status").first()).toHaveText(/^Done: 2 photos/, { timeout: 15_000 });
  });

  test("throws a photo right after it is taken", async ({ page }) => {
    await open(page);
    await page.getByRole("button", { name: "Throw one" }).click();
    await page.getByRole("button", { name: "Take a photo" }).click();
    await page.getByRole("button", { name: "Take photo", exact: true }).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(page.getByRole("button", { name: /^Your photo\. Arrow keys/ })).toBeVisible({ timeout: 15_000 });
    expect(await running(page)).toBe(0);

    // Escape closes it and gives the focus back.
    const opener = page.getByRole("button", { name: "Camera", exact: true }).last();
    await opener.click();
    await expect(page.getByRole("button", { name: "Take photo", exact: true })).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(opener).toBeFocused();
    expect(await running(page)).toBe(0);
  });

  test("explains a blocked camera and offers a file instead", async ({ page }) => {
    await page.addInitScript(() => {
      navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException("no", "NotAllowedError"));
    });
    await open(page);
    await page.getByRole("button", { name: "Take photos" }).click();
    const camera = page.getByRole("dialog");
    await expect(camera.getByRole("alert")).toContainText("The camera is blocked");
    await camera.getByLabel("Photo files").setInputFiles(await photos(page, 1));
    await expect(camera).toHaveCount(0);
    await expect(page.getByRole("status").first()).toHaveText(/^Done: 1 photo/, { timeout: 15_000 });
  });
});

test("a good throw lands in the middle bin and reveals the result", async ({ page }) => {
  const { ball, pull } = await ready(page);
  const names = await binNames(page);
  expect(names).toHaveLength(5);
  await expect(page.getByRole("region", { name: "Result" })).toHaveCount(0);

  await pull(0, 0.16 * HEIGHT);
  const result = page.getByRole("region", { name: "Result" });
  await expect(result).toBeVisible();
  await expect(result).toContainText(`You picked ${lower(names[MIDDLE_BIN])}`);
  await expect(result).toContainText("640 by 480 pixels");
  await expect(page.getByText(new RegExp(`It landed in the ${lower(names[MIDDLE_BIN])} bin`))).toBeVisible();

  await page.getByRole("button", { name: "Throw again" }).click();
  await expect(result).toHaveCount(0);
  await expect(ball).toBeVisible();
});

test("shows whether the throw was right once the photo is in", async ({ page }) => {
  // Real photos the model is sure about, so there is always a right bin.
  const photo = path.join(PARITY_DIR, "images/plastic");
  test.skip(!fs.existsSync(photo), "the parity photos are missing; set PARITY_DIR");
  const { ball } = await ready(page);
  const files = fs.readdirSync(photo).map((f) => path.join(photo, f));
  const input = page.getByLabel("Photo file", { exact: true }).last();
  const stage = page.getByRole("list", { name: "Bins" }).last();
  const seen = new Set<string>();
  for (const file of files.slice(0, 6)) {
    await input.setInputFiles(file);
    await expect(ball).toBeVisible();
    const names = (await binNames(page)).map(lower);
    for (const aimed of [names.indexOf("plastic"), (names.indexOf("plastic") + 1) % 5]) {
      await expect(page.getByText(/^(Correct!|Wrong bin|Not sure)$/)).toHaveCount(0); // nothing is given away before
      await ball.focus();
      await page.keyboard.press("ArrowUp");
      const key = aimed > MIDDLE_BIN ? "ArrowRight" : "ArrowLeft";
      for (let i = 0; i < PRESSES_PER_BIN * Math.abs(aimed - MIDDLE_BIN); i++) await page.keyboard.press(key);
      await page.keyboard.press("Enter");
      const result = page.getByRole("region", { name: "Result" });
      await expect(result).toBeVisible();
      const says = (await result.getByRole("heading", { level: 2 }).innerText()).split(",")[0].toLowerCase();
      const verdict = says === "not sure" ? "Not sure" : says === names[aimed] ? "Correct!" : "Wrong bin";
      await expect(page.getByText(verdict, { exact: true }).first()).toBeVisible();
      const status = page.getByText(/It landed in the/);
      if (verdict !== "Not sure") await expect(status).toContainText(verdict);
      expect(await stage.locator("li").count()).toBe(5);
      seen.add(verdict);
      await page.getByRole("button", { name: "Throw again" }).click();
    }
  }
  expect([...seen]).toEqual(expect.arrayContaining(["Correct!", "Wrong bin"]));
});

test("the photo flies through the dots it showed", async ({ page }) => {
  const { hold } = await ready(page);
  await hold(-9, 0.16 * HEIGHT);
  // The dots, read back from the canvas as rows that hold accent-colored pixels above the start.
  const drawn = await page.evaluate(() => {
    const canvas = document.querySelector("canvas")!;
    const { width, height } = canvas;
    const { data } = canvas.getContext("2d")!.getImageData(0, 0, width, height);
    const points = new Set<string>();
    for (let y = 0; y < height * 0.69; y++) for (let x = 0; x < width; x++) if (data[(y * width + x) * 4 + 3] > 200) points.add(`${x},${y}`);
    return [...points].map((p) => p.split(",").map(Number));
  });
  expect(drawn.length).toBeGreaterThan(500);
  const route = page.evaluate(
    () =>
      new Promise<number[][]>((done) => {
        const photo = document.querySelector<HTMLElement>('button[aria-label^="Your photo"]')!;
        const stage = photo.parentElement!;
        const seen: number[][] = [];
        const began = performance.now();
        const look = () => {
          const [a, b] = [photo.getBoundingClientRect(), stage.getBoundingClientRect()];
          seen.push([a.x + a.width / 2 - b.x, a.y + a.height / 2 - b.y]);
          if (performance.now() - began < 1200) requestAnimationFrame(look);
          else done(seen);
        };
        look();
      }),
  );
  await page.mouse.up();
  const seen = await route;
  const near = ([x, y]: number[]) => Math.min(...seen.slice(1).map(([a, b], i) => {
    const [px, py] = seen[i];
    const length = (a - px) ** 2 + (b - py) ** 2;
    const t = length ? Math.max(0, Math.min(1, ((x - px) * (a - px) + (y - py) * (b - py)) / length)) : 0;
    return Math.hypot(x - px - t * (a - px), y - py - t * (b - py));
  }));
  expect(Math.max(...drawn.map(near))).toBeLessThan(9); // a dot has a radius of up to 6.5 pixels
});

test("a miss keeps the result hidden and lets you throw again", async ({ page }) => {
  const { ball, pull } = await ready(page);
  await pull(0, 0.1 * HEIGHT);
  await expect(page.getByText(/Too soft/)).toBeVisible();
  await settled(ball);
  await pull(0, 0.2 * HEIGHT);
  await expect(page.getByText(/Too hard/)).toBeVisible();
  await settled(ball);
  await pull(60, 0.16 * HEIGHT);
  await expect(page.getByText(/beside the bins/)).toBeVisible();
  await expect(page.getByRole("region", { name: "Result" })).toHaveCount(0);
  await settled(ball);
  await pull(0, 0.16 * HEIGHT);
  await expect(page.getByRole("region", { name: "Result" })).toBeVisible();
});

test("keeps the aim when the window changes size", async ({ page }) => {
  const { ball } = await ready(page);
  const fromCenter = () => ball.evaluate((b) => {
    const [own, court] = [b, b.parentElement!].map((el) => el.getBoundingClientRect());
    return Math.round(own.left + own.width / 2 - court.left - court.width / 2);
  });
  const courtWidth = () => ball.evaluate((b) => b.parentElement!.getBoundingClientRect().width);
  const aimed = -PRESSES_PER_BIN * PULL_PER_PRESS; // the pull goes the other way
  await ball.focus();
  await page.keyboard.press("ArrowUp");
  for (let i = 0; i < PRESSES_PER_BIN; i++) await page.keyboard.press("ArrowRight");
  await expect.poll(fromCenter).toBe(aimed);
  const before = await courtWidth();
  await page.setViewportSize({ width: 1000, height: 720 });
  await expect.poll(courtWidth).not.toBe(before);
  // Two frames, so that the court has reacted to its new size.
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
  expect(await fromCenter()).toBe(aimed);
});

test("can be played with the keyboard", async ({ page }) => {
  const { ball } = await ready(page);
  const names = await binNames(page);
  await ball.focus();
  const scroll = await page.evaluate(() => window.scrollY);
  await page.keyboard.press("ArrowUp"); // starts aiming
  for (let i = 0; i < PRESSES_PER_BIN; i++) await page.keyboard.press("ArrowRight");
  expect(await page.evaluate(() => window.scrollY)).toBe(scroll);
  await page.keyboard.press("Enter");
  const result = page.getByRole("region", { name: "Result" });
  await expect(result).toContainText(`You picked ${lower(names[MIDDLE_BIN + 1])}`);
  await expect(result).toBeFocused();
});

test("skips the animations when the visitor prefers less motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const { pull } = await ready(page);
  await pull(0, 0.16 * HEIGHT);
  await expect(page.getByRole("region", { name: "Result" })).toBeVisible({ timeout: 400 });
  await page.getByRole("button", { name: "Sort a batch" }).click();
  await page.getByLabel("Photo files").setInputFiles(await photos(page, 12));
  await expect(page.getByRole("status").first()).toHaveText(/^Done: 12 photos/, { timeout: 3000 });
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 375, height: 740 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });

  test("a finger can throw without scrolling the page", async ({ page }) => {
    const { ball } = await ready(page);
    const names = await binNames(page);
    const box = (await ball.boundingBox())!;
    const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
    const scroll = await page.evaluate(() => window.scrollY);
    const cdp = await page.context().newCDPSession(page);
    const touch = (type: string, points: object[]) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: points } as never);
    await touch("touchStart", [{ x, y }]);
    for (let i = 1; i <= 10; i++) await touch("touchMove", [{ x, y: y + i * 8 }]);
    await touch("touchEnd", []);
    await expect(page.getByRole("region", { name: "Result" })).toContainText(`You picked ${lower(names[MIDDLE_BIN])}`);
    expect(await page.evaluate(() => window.scrollY)).toBe(scroll);
  });

  for (const width of [320, 375]) {
    test(`nothing is wider than a ${width} pixel screen`, async ({ page }) => {
      await page.setViewportSize({ width, height: 740 });
      const { ball } = await ready(page);
      const wide = () => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(await wide()).toBeLessThanOrEqual(0);
      await ball.focus();
      await page.keyboard.press("ArrowUp");
      await page.keyboard.press("Enter");
      await expect(page.getByRole("region", { name: "Result" })).toBeVisible();
      expect(await wide()).toBeLessThanOrEqual(0);
    });
  }
});
