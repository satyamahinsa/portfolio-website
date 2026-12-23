// The page must give the same answers as Python on test posters. Run evaluate.py first; it needs the dataset.
import fs from "node:fs";
import { expect, test } from "@playwright/test";
import { listen, read } from "./reader.mjs";

type Row = { file: string; text: string; p: number };
const files = [0, 1, 2].map((k) => `results-${k}.json`);
const COUNT = Number(process.env.POSTERS ?? 60);

test("the page gives the same answers as Python", async ({ page }) => {
  test.skip(!files.every((f) => fs.existsSync(f)), "the results of evaluate.py are missing");
  test.setTimeout(COUNT * 20_000);
  const rows: Row[] = files.flatMap((f) => JSON.parse(fs.readFileSync(f, "utf8")));
  const picked = Array.from({ length: COUNT }, (_, i) => rows[Math.floor((i * rows.length) / COUNT)]);
  await listen(page);
  await page.goto("/projects/online-gambling-poster-classification", { waitUntil: "networkidle" });
  const times: number[] = [];
  const changed: string[] = [];
  let sameText = 0;
  for (const row of picked) {
    const { words, p, ms } = await read(page, fs.readFileSync(row.file));
    const text = words.filter((w: { change?: string }) => w.change !== "removed").map((w: { text: string }) => w.text).join(" ");
    sameText += Number(text === row.text);
    times.push(ms);
    if (p > 0.5 !== row.p > 0.5) changed.push(`${row.file.split(/[\\/]/).at(-1)}: Python ${row.p.toFixed(3)}, page ${p.toFixed(3)}`);
  }
  times.sort((a, b) => a - b);
  // Printed on purpose: these numbers describe how the page does.
  console.log(`Same answer: ${COUNT - changed.length} of ${COUNT}. Same text: ${sameText}. Median time ${(times[COUNT >> 1] / 1000).toFixed(1)} s, slowest ${(times[COUNT - 1] / 1000).toFixed(1)} s.`, changed);
  expect(changed.length).toBeLessThanOrEqual(COUNT * 0.05);
});
