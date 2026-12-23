// The page's own versions of the Python steps must give what Python gives. reference.json holds Python's results.
import fs from "node:fs";
import { expect, test } from "vitest";
import { findWords, joinWords } from "@/components/online-gambling-poster-classification/reader/boxes";
import { clean, joined } from "@/components/online-gambling-poster-classification/reader/clean";
import { bicubic, resize, type Point } from "@/components/online-gambling-poster-classification/reader/pixels";
import { createTokenizer } from "@/components/online-gambling-poster-classification/reader/tokenizer";

const reference = JSON.parse(fs.readFileSync("reference.json", "utf8"));

test.each(reference.clean as { text: string; clean: string }[])("cleans $text like Python", ({ text, clean: expected }) => {
  expect(joined(clean(text))).toBe(expected);
});

test("says which words were corrected or removed", () => {
  expect(clean("SL0T gacor 100")).toEqual([{ text: "slot", change: "corrected" }, { text: "gacor" }, { text: "100", change: "removed" }]);
});

test("finds the same words and lines as EasyOCR", () => {
  const [width, height] = [200, 120];
  const maps = new Float32Array(width * height * 2);
  for (const [x, y, w, h, tilt] of reference.shapes)
    for (let row = 0; row < h; row++) for (let i = 0; i < w; i++) maps[2 * ((y + row) * width + x + row * tilt + i)] = 0.9;
  const words = findWords(maps, width, height).map((box) => box.map(([x, y]): Point => [Math.trunc(x * 2), Math.trunc(y * 2)]));
  expect(words).toHaveLength(reference.words.length);
  words.flat(2).forEach((v, i) => expect(Math.abs(v - reference.words.flat(2)[i])).toBeLessThanOrEqual(1));
  const lines = joinWords(reference.words);
  expect(lines.flat).toEqual(reference.flat);
  expect(lines.tilted).toHaveLength(reference.tilted.length);
  lines.tilted.flat(2).forEach((v, i) => expect(v).toBeCloseTo(reference.tilted.flat(2)[i], 3));
});

test("resizes like Pillow", () => {
  const { gray, resized } = reference;
  const out = resize(gray.data, gray.width, gray.height, resized.width, resized.height, bicubic);
  out.forEach((v, i) => expect(Math.abs(v - resized.data[i])).toBeLessThanOrEqual(1));
});

test("splits words into the likeliest pieces", () => {
  const split = createTokenizer("▁slot -1\n▁s -1\nlot -1\ns -5\n▁ -1");
  expect(split("slot")).toEqual([0, 4, 2]); // one piece beats two
  expect(split("slots")).toEqual([0, 4, 7, 2]);
  expect(split("")).toEqual([0, 2]);
  expect(split("slot ".repeat(300))).toHaveLength(128); // the longest text the model takes
});
