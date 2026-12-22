// The page must give the same answers as Python on 200 validation photos.
import fs from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";
import { listenToWorker, PAGE, PARITY_DIR, SITE_DIR } from "./site.mjs";

type Expected = { path: string; label: string; logits: number[] };
type Answer = { id: number; ok: boolean; probabilities: number[] };

test("the page gives the same answers as Python", async ({ page }) => {
  test.skip(!fs.existsSync(PARITY_DIR), "the parity photos are missing; set PARITY_DIR");
  test.setTimeout(300_000);
  const expected: Expected[] = JSON.parse(fs.readFileSync(path.join(PARITY_DIR, "expected.json"), "utf8"));
  const metadataFile = path.join(SITE_DIR, "public/models/waste-sorter/model-metadata.json");
  const { labels, temperature } = JSON.parse(fs.readFileSync(metadataFile, "utf8"));
  expect(expected).toHaveLength(200);

  // Listen in on the page's own worker, 50 photos at a time.
  await page.addInitScript(listenToWorker);
  const answers: Answer[] = [];
  for (let from = 0; from < expected.length; from += 50) {
    await page.goto(PAGE);
    const files = expected.slice(from, from + 50).map((e) => path.join(PARITY_DIR, "images", e.path));
    await page.getByLabel("Photo files").setInputFiles(files);
    await expect(page.getByRole("status").first()).toHaveText(/^Done: 50 photos sorted/, { timeout: 60_000 });
    const batch = await page.evaluate(() =>
      (window as never as { workerMessages: Answer[] }).workerMessages
        .filter((data) => "id" in data)
        .map(({ id, ok, probabilities }) => ({ id, ok, probabilities })),
    );
    answers.push(...batch.sort((a, b) => a.id - b.id));
  }

  // Python's probabilities, from its logits and the same temperature as the page.
  const best = (values: number[]) => values.indexOf(Math.max(...values));
  const differences: number[] = [];
  const changed: string[] = [];
  expected.forEach(({ path: name, logits }, i) => {
    const powers = logits.map((v) => Math.exp(v / temperature));
    const total = powers.reduce((a, b) => a + b, 0);
    const python = powers.map((v) => v / total);
    const browser = answers[i].probabilities;
    differences.push(Math.max(...python.map((p, k) => Math.abs(p - browser[k]))));
    if (best(python) !== best(browser)) changed.push(`${name}: Python ${labels[best(python)]}, browser ${labels[best(browser)]}`);
  });
  differences.sort((a, b) => a - b);
  // Printed on purpose: the numbers go into CLAUDE.md.
  console.log(
    `Same answer: ${200 - changed.length} of 200. ` +
      `Difference in probability: median ${differences[100].toFixed(5)}, largest ${differences[199].toFixed(5)}`,
  );
  if (changed.length) console.log(changed.join("\n"));
  expect(changed.length).toBeLessThanOrEqual(2); // at least 99%
});
