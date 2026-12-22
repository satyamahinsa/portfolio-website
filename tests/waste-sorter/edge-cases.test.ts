// Unusual inputs and random checks of the page logic: file limits, probabilities, bins, the queue, physics, and resizing.
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { problemWith } from "@/components/waste-sorter/classifier/files";
import { metadata } from "@/components/waste-sorter/classifier/model";
import { percent, rank, softmax } from "@/components/waste-sorter/classifier/prediction";
import { middleSquare } from "@/components/waste-sorter/classifier/resize";
import { pickBins } from "@/components/waste-sorter/throw/choices";
import { aim, limitPull, positionAt, type Court } from "@/components/waste-sorter/throw/physics";
import { reducer, type Item } from "@/components/waste-sorter/auto-sort/state";

const MB = 1024 * 1024;

/** A seeded random number generator (mulberry32), so random tests repeat exactly. */
function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

describe("file checks", () => {
  const check = (name: string, type: string, size = MB) => problemWith({ name, type, size });

  it("t36 accepts exactly 10 MB, an empty file, upper-case and unicode names", () => {
    expect(check("a.jpg", "image/jpeg", 10 * MB)).toBeNull();
    expect(check("a.jpg", "image/jpeg", 0)).toBeNull(); // the worker reports it as unreadable later
    expect(check("FOTO.JPG", "image/jpeg")).toBeNull();
    expect(check("sampah 🍌 ünïcødé.png", "image/png")).toBeNull();
    expect(check("x".repeat(300) + ".webp", "image/webp")).toBeNull();
  });

  it("t37 refuses HEIC by name or type, other types, and one byte over 10 MB", () => {
    for (const [name, type] of [["a.heic", ""], ["a.HEIF", "image/heif"], ["a.jpg", "image/heic"]])
      expect(check(name, type)).toMatch(/HEIC/);
    for (const type of ["image/gif", "image/svg+xml", "image/bmp", "", "text/html"]) expect(check("a.jpg", type)).toMatch(/JPG, PNG, or WebP/);
    expect(check("a.png", "image/png", 10 * MB + 1)).toMatch(/over 10 MB/);
  });
});

describe("probabilities", () => {
  it("t38 softmax matches the formula, survives huge logits, and keeps the order under the real temperature", () => {
    const logits = [2.5, -1, 0.3, 7, 7, -30, 0, 1, 2, 3];
    const t = metadata.temperature;
    const powers = logits.map((v) => Math.exp(v / t));
    const total = powers.reduce((a, b) => a + b);
    softmax(logits, t).forEach((p, i) => expect(p).toBeCloseTo(powers[i] / total, 12));
    expect(softmax([1e6, 0, -1e6], 1)).toEqual([1, 0, 0]);
    expect(softmax(logits, t).every(Number.isFinite)).toBe(true);
  });

  it("t39 the threshold is inclusive and percent never shows 0% or 100% wrongly", () => {
    const labels = metadata.labels;
    const at = (top: number) => [top, ...Array(9).fill((1 - top) / 9)];
    expect(rank(at(metadata.threshold), metadata).sure).toBe(true);
    expect(rank(at(metadata.threshold - 1e-9), metadata).sure).toBe(false);
    expect(rank(at(0.1), { labels, threshold: metadata.threshold }).sure).toBe(false);
    expect([0.0049, 0.005, 0.5, 0.9949, 0.995, 0.9999, 1].map(percent)).toEqual(["<1%", "1%", "50%", "99%", ">99%", ">99%", "100%"]);
  });
});

describe("throw bins", () => {
  it("t40 always five different real labels with both top guesses, and the winner's place is spread evenly", () => {
    const random = seeded(1);
    const places = Array(5).fill(0);
    for (let round = 0; round < 5000; round++) {
      const probabilities = Array.from({ length: 10 }, () => random());
      const { scores } = rank(probabilities, metadata);
      const bins = pickBins(scores, random);
      expect(new Set(bins).size).toBe(5);
      expect(bins.every((b) => metadata.labels.includes(b))).toBe(true);
      expect(bins).toEqual(expect.arrayContaining([scores[0].label, scores[1].label]));
      places[bins.indexOf(scores[0].label)]++;
    }
    for (const count of places) expect(Math.abs(count - 1000)).toBeLessThan(150); // about 1000 each
  });
});

describe("the batch queue", () => {
  const items: Item[] = [0, 1, 2].map((id) => ({ id, name: `${id}.jpg`, url: "", status: "waiting" }));
  const prediction = (sure: boolean) => ({ scores: [{ label: "glass", p: 0.9 }], sure, crop: new Blob(), width: 1, height: 1, ms: 1 });

  it("t41 ignores answers for unknown photos, never moves a failed or sorted photo, and resets to empty", () => {
    expect(reducer(items, { type: "predicted", id: 99, prediction: prediction(true), url: "x" })).toEqual(items);
    let state = reducer(items, { type: "failed", id: 0, error: "broken" });
    state = reducer(state, { type: "predicted", id: 1, prediction: prediction(true), url: "x" });
    state = reducer(state, { type: "predicted", id: 2, prediction: prediction(false), url: "y" });
    state = reducer(state, { type: "land all" });
    expect(state.map((i) => [i.status, i.bin])).toEqual([["failed", undefined], ["sorted", "glass"], ["sorted", "unsure"]]);
    expect(reducer(state, { type: "landed", id: 1 })).toEqual(state);
    expect(reducer(state, { type: "reset" })).toEqual([]);
  });
});

describe("throw physics", () => {
  const labels = ["metal", "plastic", "paper", "glass", "shoes"];
  const court = (width: number, height: number): Court => {
    const gap = 4, side = 4, bin = (width - 2 * side - 4 * gap) / 5;
    return { width, height, rim: 120, photo: 72, slots: labels.map((label, i) => ({ label, left: side + i * (bin + gap), right: side + i * (bin + gap) + bin })) };
  };

  it("t42 for 2000 random pulls: the pull is limited, and a photo counted 'in' is falling inside that bin at the rim", () => {
    const random = seeded(2);
    for (const c of [court(318, 500), court(1100, 560), court(270, 500)]) {
      for (let k = 0; k < 2000; k++) {
        const pull = limitPull(c, { x: (random() - 0.5) * 600, y: random() * 600 - 100 });
        expect(Math.hypot(pull.x, pull.y)).toBeLessThanOrEqual(0.2 * c.height * Math.SQRT2 + 1e-9);
        expect(pull.y).toBeGreaterThanOrEqual(0);
        const thrown = aim(c, pull);
        if (thrown.outcome.kind !== "in") continue;
        const label = thrown.outcome.label;
        const slot = c.slots.find((s) => s.label === label)!;
        const at = positionAt(thrown, thrown.arrival);
        const before = positionAt(thrown, thrown.arrival - 0.001);
        expect(at.x).toBeGreaterThanOrEqual(slot.left);
        expect(at.x).toBeLessThanOrEqual(slot.right);
        expect(at.y).toBeGreaterThan(before.y); // falling, since y grows downward
      }
    }
  });
});

// Fingerprints of what Python (torchvision Resize 224 bilinear + antialias, CenterCrop 224) makes of the
// test pattern, for sizes the project's own resize test does not cover. Written by resize_reference.py.
const PYTHON = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, "resize_reference.json"), "utf8")) as [number, number, string][];

it.each(PYTHON)("t43 resizes an unusual %i by %i photo exactly like Python", (width, height, fingerprint) => {
  const square = middleSquare(width, height, 224, (left, top, w, h) => {
    const part = new Uint8Array(w * h * 4);
    for (let i = 0; i < w * h; i++) {
      const [x, y] = [left + (i % w), top + Math.floor(i / w)];
      for (let c = 0; c < 3; c++) part[4 * i + c] = (x * 7 + y * 13 + c * 50 + ((x * y) % 31) * 5) & 255;
    }
    return part;
  });
  expect(square.length).toBe(224 * 224 * 4);
  const rgb = square.filter((_, i) => i % 4 !== 3);
  expect(createHash("sha256").update(rgb).digest("hex")).toBe(fingerprint);
});
