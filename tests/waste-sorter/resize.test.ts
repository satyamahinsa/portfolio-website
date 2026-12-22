// The browser resize must match Python pixel for pixel.
import { createHash } from "node:crypto";
import { expect, it } from "vitest";
import { middleSquare } from "@/components/waste-sorter/classifier/resize";

// Width, height, and the fingerprint of what Python makes of the same test pattern. Written by pillow.py.
const FROM_PYTHON: [number, number, string][] = [
  [640, 480, "df734a1d8ea3d3b8901fb350def6cd49aa4b75f4b93eb2842f87e4f1fd169bf5"],
  [480, 640, "67e7794a23f0ceb35f148e9fd744a1b9b9a44025abbce92acbbb9f337d402d75"],
  [4032, 3024, "d5e9f20316707ce041e88674ad8f9d1e8902c8cb6212e102c384e8daec74ac93"],
  [75, 200, "41ec041abee33a422f636a160cea1fba221874a2c83f37fa977cccf59e8b27fc"],
  [224, 224, "5682a1f8af51aa1a0b2006e8062f255935f8a648cb847ff5cbf317262ad1c99d"],
  [225, 1000, "3f6ee81445c1f0b8038834f743dbb2c5ea36f9474365e10e3bafebf7930a3394"],
  [301, 299, "5165214ca26fae759bd5fa94afa3d0df5299da747e6d0971ed47eaaee67cc094"],
  [1000, 227, "8c704597e95cc1694d6eb1fbeb9d5ac79e437c27eb9d90254ce33b1c2b520588"],
  [100, 90, "a109254707b90a50a91c20f5810a17c25b64e47bafba154e232d50626b5e6fee"],
];

it.each(FROM_PYTHON)("resizes %i by %i pixels exactly like Python", (width, height, fingerprint) => {
  const square = middleSquare(width, height, 224, (left, top, w, h) => {
    const part = new Uint8Array(w * h * 4);
    for (let i = 0; i < w * h; i++) {
      const [x, y] = [left + (i % w), top + Math.floor(i / w)];
      for (let c = 0; c < 3; c++) part[4 * i + c] = (x * 7 + y * 13 + c * 50 + ((x * y) % 31) * 5) & 255;
    }
    return part;
  });
  const rgb = square.filter((_, i) => i % 4 !== 3);
  expect(createHash("sha256").update(rgb).digest("hex")).toBe(fingerprint);
});
