// The browser resize must match Python pixel for pixel.
import { createHash } from "node:crypto";
import fs from "node:fs";
import { expect, test } from "vitest";
import { middleSquare } from "@/components/food-calorie-estimator/classifier/resize";

const reference: [number, number, string][] = JSON.parse(fs.readFileSync("resize_reference.json", "utf8"));

test.each(reference)("resizes %i by %i pixels exactly like Python", (width, height, fingerprint) => {
  const square = middleSquare(width, height, 256, 224, (left, top, w, h) => {
    const part = new Uint8Array(w * h * 4);
    for (let i = 0; i < w * h; i++) {
      const [x, y] = [left + (i % w), top + Math.floor(i / w)];
      for (let c = 0; c < 3; c++) part[4 * i + c] = (x * 7 + y * 13 + c * 50 + ((x * y) % 31) * 5) & 255;
    }
    return part;
  });
  expect(createHash("sha256").update(square.filter((_, i) => i % 4 !== 3)).digest("hex")).toBe(fingerprint);
});
