// The page must give the same answers as Python on 200 validation photos. Write them first with parity.py.
import fs from "node:fs";
import { expect, test } from "@playwright/test";

type Expected = { file: string; label: string; probabilities: number[] };
type Answer = { ok: boolean; probabilities: number[]; ms: number };

test("the page gives the same answers as Python", async ({ page }) => {
  test.skip(!fs.existsSync("parity/expected.json"), "the parity photos are missing; see parity.py");
  test.setTimeout(600_000);
  const expected: Expected[] = JSON.parse(fs.readFileSync("parity/expected.json", "utf8"));

  // Listen in on the page's own worker.
  await page.addInitScript(() => {
    const answers: unknown[] = ((window as never as { answers: unknown[] }).answers = []);
    const Original = window.Worker;
    window.Worker = class extends Original {
      constructor(url: string | URL, options?: WorkerOptions) {
        super(url, options);
        this.addEventListener("message", ({ data }) => "id" in data && answers.push(data));
      }
    };
  });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/projects/food-calorie-estimator", { waitUntil: "networkidle" }); // the page must be ready for the first photo
  for (let i = 0; i < expected.length; i++) {
    await page.getByLabel("Photo file").setInputFiles(`parity/${expected[i].file}`);
    await page.waitForFunction((n) => (window as never as { answers: unknown[] }).answers.length > n, i, { timeout: 60_000 });
  }
  const answers = await page.evaluate(() => (window as never as { answers: Answer[] }).answers);

  const best = (values: number[]) => values.indexOf(Math.max(...values));
  const middle = (values: number[]) => values.sort((a, b) => a - b)[Math.floor(values.length / 2)];
  const differences = expected.map((e, i) => Math.max(...e.probabilities.map((p, k) => Math.abs(p - answers[i].probabilities[k]))));
  const changed = expected.filter((e, i) => best(e.probabilities) !== best(answers[i].probabilities)).map((e) => e.file);
  // Printed on purpose: the numbers go into CLAUDE.md.
  console.log(
    `Same answer: ${expected.length - changed.length} of ${expected.length}. Largest difference in probability per photo: ` +
      `median ${middle([...differences]).toFixed(4)}, highest ${Math.max(...differences).toFixed(4)}. Median time ${middle(answers.map((a) => a.ms)).toFixed(0)} ms.`,
    changed,
  );
  expect(changed.length).toBeLessThanOrEqual(2); // at least 99%
});
