// Logic of the page that needs no browser: ranking, model files, file checks, bin choice, and the batch queue.
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { problemWith } from "@/components/waste-sorter/classifier/files";
import { evaluation, metadata } from "@/components/waste-sorter/classifier/model";
import { percent, rank, softmax } from "@/components/waste-sorter/classifier/prediction";
import { pickBins } from "@/components/waste-sorter/throw/choices";
import { MAX_PHOTOS, reducer, type Item } from "@/components/waste-sorter/auto-sort/state";
import { SITE_DIR } from "./site.mjs";

const MB = 1024 * 1024;
const prediction = (probabilities: number[]) => ({
  ...rank(probabilities, { labels: ["glass", "metal", "paper"], threshold: 0.5 }),
  crop: new Blob(),
  width: 10,
  height: 10,
  ms: 1,
});

describe("ranking", () => {
  it("puts the winner first and checks it against the threshold", () => {
    expect(prediction([0.2, 0.7, 0.1])).toMatchObject({ sure: true, scores: [{ label: "metal" }, { label: "glass" }, { label: "paper" }] });
    expect(prediction([0.4, 0.35, 0.25]).sure).toBe(false);
    expect(prediction([0.5, 0.3, 0.2]).sure).toBe(true);
  });

  it("never rounds a small chance to 0% or an uncertain one to 100%", () => {
    expect([0, 0.004, 0.005, 0.714, 0.994, 0.996, 1].map(percent)).toEqual(["<1%", "<1%", "1%", "71%", "99%", ">99%", "100%"]);
  });
});

describe("the model files", () => {
  const folder = path.join(SITE_DIR, "public/models/waste-sorter");

  it("belong together", () => {
    const model = fs.readFileSync(path.join(folder, "model.onnx"));
    expect(createHash("sha256").update(model).digest("hex")).toBe(metadata.sha256);
    expect(model.length).toBeLessThan(25 * MB); // the host refuses larger files
    expect(evaluation.per_class.map((c) => c.label)).toEqual(metadata.labels);
    expect(evaluation.per_class.reduce((sum, c) => sum + c.photos, 0)).toBe(evaluation.photos);
  });
});

it("lowers the confidence but keeps the order when it applies the temperature", () => {
  const [plain, calibrated] = [1, 2].map((t) => softmax([4, 1, -2], t));
  expect(plain[0]).toBeCloseTo(0.9503, 4);
  expect(calibrated[0]).toBeCloseTo(0.7856, 4);
  expect(calibrated.reduce((a, b) => a + b)).toBeCloseTo(1, 12);
  expect(softmax([1000, 0], 1)).toEqual([1, 0]);
});

describe("file checks", () => {
  const file = (name: string, type: string, size = MB) => problemWith({ name, type, size });
  it("accepts JPG, PNG, and WebP up to 10 MB", () => {
    for (const type of ["image/jpeg", "image/png", "image/webp"]) expect(file("a", type, 10 * MB)).toBeNull();
  });
  it("explains what is wrong with other files", () => {
    expect(file("a.jpg", "image/jpeg", 10 * MB + 1)).toMatch(/over 10 MB/);
    expect(file("IMG_1.HEIC", "")).toMatch(/HEIC/); // Windows reports no type for these
    expect(file("a.pdf", "application/pdf")).toMatch(/JPG, PNG, or WebP/);
  });
});

it("offers five bins: the two best guesses and three others", () => {
  const { scores } = rank([0.02, 0.4, 0.03, 0.05, 0.3, 0.04, 0.06, 0.05, 0.03, 0.02], metadata);
  const first = new Set<string>();
  for (let i = 0; i < 200; i++) {
    const bins = pickBins(scores);
    expect(new Set(bins).size).toBe(5);
    expect(bins).toContain(scores[0].label);
    expect(bins).toContain(scores[1].label);
    first.add(bins[0]);
  }
  expect(first.size).toBeGreaterThan(5); // the order gives nothing away
});

describe("a batch", () => {
  const items = [0, 1].map((id): Item => ({ id, name: `${id}.jpg`, url: "", status: "waiting" }));
  const predicted = (id: number, p: number[]) => ({ type: "predicted", id, prediction: prediction(p), url: "crop" }) as const;

  it("moves a photo to the bin of the winner, or to Unsure", () => {
    const after = [predicted(0, [0.9, 0.05, 0.05]), predicted(1, [0.4, 0.3, 0.3])].reduce(reducer, items);
    expect(after.map((i) => [i.status, i.bin])).toEqual([["moving", "glass"], ["moving", "unsure"]]);
    expect(reducer(after, { type: "land all" }).every((i) => i.status === "sorted")).toBe(true);
  });

  it("does not bring back a photo that failed or was cleared", () => {
    const failed = reducer(items, { type: "failed", id: 0, error: "x" });
    expect(reducer(failed, { type: "landed", id: 0 })[0].status).toBe("failed");
    expect(reducer([], predicted(0, [1, 0, 0]))).toEqual([]);
  });

  it("takes at most 50 photos at once", () => expect(MAX_PHOTOS).toBe(50));
});
