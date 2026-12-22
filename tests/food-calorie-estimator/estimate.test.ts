// The page's own math, its privacy promise, and its copies of the project's files.
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { expect, test } from "vitest";
import { metadata } from "@/components/food-calorie-estimator/classifier/model";
import { estimate, type Food } from "@/components/food-calorie-estimator/estimate";
import { foods } from "@/components/food-calorie-estimator/foods";
import { evaluation } from "@/components/food-calorie-estimator/results";

const folder = path.resolve("../../src/components/food-calorie-estimator");
const models = path.resolve("../../public/models/food-calorie-estimator");
const read = (file: string) => fs.readFileSync(file, "utf8");

type Case = { class_id: string; per_100g: Food["per_100g"]; grams: number; expected: Record<"low" | "high" | "protein" | "fat" | "carbs", number> };
const cases: Case[] = JSON.parse(read("estimate_reference.json"));
const run = (c: Case) => estimate({ per_100g: c.per_100g } as Food, c.grams, [0.7, 1.3])!;

test("calories and macros equal Python's for every dish", () => {
  expect(new Set(cases.map((c) => c.class_id)).size).toBe(101);
  for (const c of cases) {
    const got = run(c);
    for (const key of Object.keys(c.expected) as (keyof Case["expected"])[]) {
      expect(got[key], `${c.class_id}, ${c.grams} g, ${key}`).toBeCloseTo(c.expected[key], 8);
    }
  }
});

test("the page stores nothing in the browser and only fetches its own model", () => {
  const files = fs.readdirSync(folder, { recursive: true }).map(String).filter((f) => /\.tsx?$/.test(f));
  const code = files.map((f) => read(path.join(folder, f))).join("\n");
  const banned = ["localStorage", "sessionStorage", "indexedDB", "document.cookie", "caches.open", "sendBeacon", "XMLHttpRequest", "WebSocket", "FormData"];
  for (const word of banned) expect(code).not.toContain(word);
  expect([...code.matchAll(/fetch\(([^,)]+)/g)].map((m) => m[1])).toEqual(["modelUrl"]);
});

test("every dish the model can name is in the nutrition table and has test results", () => {
  const ids = foods.map((f) => f.class_id).sort();
  expect(ids).toEqual([...metadata.names].sort());
  expect(evaluation.per_class.map((c) => c.class_id).sort()).toEqual(ids);
});

test("model.onnx is the file model.json and evaluation.json describe, and Cloudflare accepts its size", () => {
  const model = fs.readFileSync(path.join(models, "model.onnx"));
  expect(createHash("sha256").update(model).digest("hex")).toBe(metadata.sha256);
  expect(model.length).toBeLessThan(25 * 1024 * 1024);
  expect(evaluation.threshold).toBe(metadata.threshold);
  expect(evaluation.compared.find((m) => m.model === evaluation.model)!.size_mb).toBeCloseTo(model.length / 1e6, 1);
});

// PROJECT_DIR points to the food-calorie-estimator project, which writes these files.
const project = process.env.PROJECT_DIR;
test.skipIf(!project).each([
  ["reports/evaluation.json", path.join(folder, "evaluation.json")],
  ["data/nutrition/foods.json", path.join(folder, "foods.json")],
  ["models/classifier.json", path.join(models, "model.json")],
])("%s is the file the project last wrote", (source, copy) => {
  expect(JSON.parse(read(copy))).toEqual(JSON.parse(read(path.join(project!, source))));
});
