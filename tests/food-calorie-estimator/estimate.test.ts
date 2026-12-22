// The page's own math, its privacy promise, and its copy of the evaluation numbers.
import fs from "node:fs";
import path from "node:path";
import { expect, test } from "vitest";
import { estimate, total, type Food } from "@/components/food-calorie-estimator/estimate";

const folder = path.resolve("../../src/components/food-calorie-estimator");
const read = (file: string) => fs.readFileSync(file, "utf8");

type Case = { class_id: string; per_100g: Food["per_100g"]; grams: number; expected: Record<"low" | "high" | "protein" | "fat" | "carbs", number> };
const cases: Case[] = JSON.parse(read("estimate_reference.json"));
const run = (c: Case) => estimate({ per_100g: c.per_100g } as Food, c.grams, [0.7, 1.3])!;

test("calories and macros equal the API's for every dish", () => {
  expect(new Set(cases.map((c) => c.class_id)).size).toBe(101);
  for (const c of cases) {
    const got = run(c);
    for (const key of Object.keys(c.expected) as (keyof Case["expected"])[]) {
      expect(got[key], `${c.class_id}, ${c.grams} g, ${key}`).toBeCloseTo(c.expected[key], 8);
    }
  }
});

test("the total adds the dishes up and skips one without a weight", () => {
  const sum = total([...cases.map(run), null]);
  for (const key of ["low", "high", "protein", "fat", "carbs"] as const) {
    expect(sum[key]).toBeCloseTo(cases.reduce((s, c) => s + c.expected[key], 0), 6);
  }
});

test("the page stores nothing in the browser and only calls the estimator API", () => {
  const code = fs.readdirSync(folder).filter((f) => /\.tsx?$/.test(f)).map((f) => read(path.join(folder, f))).join("\n");
  for (const banned of ["localStorage", "sessionStorage", "indexedDB", "document.cookie", "caches.open", "navigator.sendBeacon"]) {
    expect(code).not.toContain(banned);
  }
  const calls = [...code.matchAll(/fetch\(([^,)]+)/g)].map((m) => m[1]);
  expect(calls.length).toBeGreaterThan(0);
  for (const call of calls) expect(call).toMatch(/\/api\/(foods|analyze)/);
  expect(read(path.join(folder, "api.ts"))).toContain('"photo.jpg"');
});

// PROJECT_DIR points to the food-calorie-estimator project, which writes the numbers.
const project = process.env.PROJECT_DIR;
test.skipIf(!project)("evaluation.json is the file the project last wrote", () => {
  const latest = JSON.parse(read(path.join(project!, "reports", "evaluation.json")));
  expect(JSON.parse(read(path.join(folder, "evaluation.json")))).toEqual(latest);
});
