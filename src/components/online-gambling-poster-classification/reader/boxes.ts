// Turns the two maps of EasyOCR's text detector (CRAFT) into boxes around lines of text.
// This follows craft_utils.py and group_text_box in EasyOCR 1.7.2, with the settings of the desktop app.
import type { Point } from "./pixels";

const TEXT = 0.5; // a region needs at least one pixel this certain
const LOW_TEXT = 0.4;
const LINK = 0.4;
const MIN_SIZE = 50; // smaller boxes are skipped, in pixels of the poster
const SLOPE = 0.1; // flatter boxes count as horizontal
const SAME_LINE = 0.5;
const SAME_HEIGHT = 0.5;
const GAP = 0.5;
const MARGIN = 0.1;

/** left, right, top, bottom */
export type Flat = [number, number, number, number];
export type Boxes = { flat: Flat[]; tilted: Point[][] };

const cross = (o: Point, a: Point, b: Point) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);

function hull(points: Point[]) {
  const sorted = points.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (list: Point[]) => {
    const out: Point[] = [];
    for (const p of list) {
      while (out.length > 1 && cross(out[out.length - 2], out[out.length - 1], p) <= 0) out.pop();
      out.push(p);
    }
    return out.slice(0, -1);
  };
  return [...half(sorted), ...half([...sorted].reverse())];
}

/** The smallest rectangle around the points, at any angle: four corners clockwise. */
function smallestRectangle(points: Point[]): Point[] {
  const outline = hull(points);
  let best: { area: number; corners: Point[] } | undefined;
  outline.forEach((a, i) => {
    const b = outline[(i + 1) % outline.length];
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (!length) return;
    const [ux, uy] = [(b[0] - a[0]) / length, (b[1] - a[1]) / length];
    const along = outline.map(([x, y]) => x * ux + y * uy);
    const beside = outline.map(([x, y]) => y * ux - x * uy);
    const [l, r, t, d] = [Math.min(...along), Math.max(...along), Math.min(...beside), Math.max(...beside)];
    const area = (r - l) * (d - t);
    const corner = (s: number, n: number): Point => [s * ux - n * uy, s * uy + n * ux];
    if (!best || area < best.area - 1e-6) best = { area, corners: [corner(l, t), corner(r, t), corner(r, d), corner(l, d)] };
  });
  return best?.corners ?? [points[0], points[0], points[0], points[0]];
}

/** Boxes around separate words. `maps` holds a text score and a link score for every pixel. */
export function findWords(maps: ArrayLike<number>, width: number, height: number): Point[][] {
  const text = (i: number) => maps[2 * i];
  const seen = new Uint8Array(width * height);
  const words: Point[][] = [];
  for (let start = 0; start < seen.length; start++) {
    const wanted = (i: number) => !seen[i] && (text(i) > LOW_TEXT || maps[2 * i + 1] > LINK);
    if (!wanted(start)) continue;
    const region = [start];
    seen[start] = 1;
    let [l, r, t, b, peak] = [width, 0, height, 0, 0];
    for (let k = 0; k < region.length; k++) {
      const i = region[k];
      const x = i % width;
      const y = (i - x) / width;
      [l, r, t, b, peak] = [Math.min(l, x), Math.max(r, x), Math.min(t, y), Math.max(b, y), Math.max(peak, text(i))];
      for (const [next, inside] of [[i - 1, x > 0], [i + 1, x < width - 1], [i - width, y > 0], [i + width, y < height - 1]] as const)
        if (inside && wanted(next)) {
          seen[next] = 1;
          region.push(next);
        }
    }
    if (region.length < 10 || peak < TEXT) continue;

    // Python grows the region by a square of 1 + grow pixels. Only the outline matters, so growing the ends of each row is enough.
    const [w, h] = [r - l + 1, b - t + 1];
    const grow = Math.trunc(Math.sqrt((region.length * Math.min(w, h)) / (w * h)) * 2);
    const before = grow - Math.floor((1 + grow) / 2);
    const after = Math.floor((1 + grow) / 2);
    const ends = new Map<number, [number, number]>();
    for (const i of region) {
      if (text(i) <= LOW_TEXT) continue; // a link between letters, not a letter
      const x = i % width;
      const y = (i - x) / width;
      const row = ends.get(y);
      ends.set(y, row ? [Math.min(row[0], x), Math.max(row[1], x)] : [x, x]);
    }
    const limit = (v: number, low: number, high: number, size: number) => Math.min(Math.max(v, low, 0), high, size - 1);
    const outline: Point[] = [...ends].flatMap(([y, [from, to]]) =>
      [from - before, to + after].flatMap((x) =>
        [y - before, y + after].map((v): Point => [limit(x, l - grow, r + 1 + grow, width), limit(v, t - grow, b + 1 + grow, height)]),
      ),
    );
    let box = smallestRectangle(outline);
    const [a, c] = [Math.hypot(box[0][0] - box[1][0], box[0][1] - box[1][1]), Math.hypot(box[1][0] - box[2][0], box[1][1] - box[2][1])];
    if (Math.abs(1 - Math.max(a, c) / (Math.min(a, c) + 1e-5)) <= 0.1) {
      const [xs, ys] = [outline.map((p) => p[0]), outline.map((p) => p[1])];
      const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
      box = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
    }
    const sums = box.map(([x, y]) => x + y);
    const first = sums.indexOf(Math.min(...sums));
    words.push([...box.slice(first), ...box.slice(0, first)]);
  }
  return words;
}

const mean = (values: number[]) => values.reduce((a, b) => a + b, 0) / values.length;
type Word = { l: number; r: number; t: number; b: number; middle: number; height: number };

/** Joins words that stand next to each other on a line. The word boxes are in whole pixels of the poster. */
export function joinWords(words: Point[][]): Boxes {
  const level: Word[] = [];
  const tilted: Point[][] = [];
  for (const [p1, p2, p3, p4] of words) {
    const up = (p2[1] - p1[1]) / Math.max(10, p2[0] - p1[0]);
    const down = (p3[1] - p4[1]) / Math.max(10, p3[0] - p4[0]);
    if (Math.max(Math.abs(up), Math.abs(down)) < SLOPE) {
      const [xs, ys] = [[p1[0], p2[0], p3[0], p4[0]], [p1[1], p2[1], p3[1], p4[1]]];
      const [l, r, t, b] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
      level.push({ l, r, t, b, middle: 0.5 * (t + b), height: b - t });
      continue;
    }
    const size = Math.min(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]), Math.hypot(p4[0] - p1[0], p4[1] - p1[1]));
    const margin = Math.trunc(1.44 * MARGIN * size);
    const angle13 = Math.abs(Math.atan((p1[1] - p3[1]) / Math.max(10, p1[0] - p3[0])));
    const angle24 = Math.abs(Math.atan((p2[1] - p4[1]) / Math.max(10, p2[0] - p4[0])));
    const [c13, s13, c24, s24] = [Math.cos(angle13), Math.sin(angle13), Math.cos(angle24), Math.sin(angle24)].map((v) => v * margin);
    tilted.push([[p1[0] - c13, p1[1] - s13], [p2[0] + c24, p2[1] - s24], [p3[0] + c13, p3[1] + s13], [p4[0] - c24, p4[1] + s24]]);
  }

  const lines: Word[][] = [];
  for (const word of level.sort((a, b) => a.middle - b.middle)) {
    const line = lines[lines.length - 1];
    if (line && Math.abs(mean(line.map((w) => w.middle)) - word.middle) < SAME_LINE * mean(line.map((w) => w.height))) line.push(word);
    else lines.push([word]);
  }

  const flat: Flat[] = [];
  for (const line of lines) {
    const groups: Word[][] = [];
    for (const word of line.sort((a, b) => a.l - b.l)) {
      const group = groups[groups.length - 1];
      const height = group && mean(group.map((w) => w.height));
      if (group && Math.abs(height - word.height) < SAME_HEIGHT * height && word.l - group[group.length - 1].r < GAP * (word.b - word.t)) group.push(word);
      else groups.push([word]);
    }
    for (const group of groups) {
      const l = Math.min(...group.map((w) => w.l));
      const r = Math.max(...group.map((w) => w.r));
      const t = Math.min(...group.map((w) => w.t));
      const b = Math.max(...group.map((w) => w.b));
      const margin = Math.trunc(MARGIN * Math.min(r - l, b - t));
      flat.push([l - margin, r + margin, t - margin, b + margin]);
    }
  }
  const span = (values: number[]) => Math.max(...values) - Math.min(...values);
  return {
    flat: flat.filter(([l, r, t, b]) => Math.max(r - l, b - t) > MIN_SIZE),
    tilted: tilted.filter((box) => Math.max(span(box.map((p) => p[0])), span(box.map((p) => p[1]))) > MIN_SIZE),
  };
}
