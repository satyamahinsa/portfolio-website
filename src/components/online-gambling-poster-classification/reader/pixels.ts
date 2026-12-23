// The few image operations the poster reader needs. They follow OpenCV and Pillow, which EasyOCR uses in Python.

/** One brightness value per pixel, row by row. */
export type Gray = { data: Uint8Array; width: number; height: number };

const toByte = (v: number) => Math.min(255, Math.max(0, Math.round(v)));

type Kernel = { reach: number; weight: (distance: number) => number; shrinkSmoothly: boolean };
/** OpenCV's INTER_LINEAR. It skips pixels when shrinking. */
export const linear: Kernel = { reach: 1, weight: (d) => Math.max(0, 1 - d), shrinkSmoothly: false };
/** Pillow's BICUBIC. It averages pixels when shrinking. */
export const bicubic: Kernel = {
  reach: 2,
  weight: (d) => (d < 1 ? (1.5 * d - 2.5) * d * d + 1 : d < 2 ? ((-0.5 * d + 2.5) * d - 4) * d + 2 : 0),
  shrinkSmoothly: true,
};

/** Which source pixels make up each target pixel, and how much each one counts. */
function shares(source: number, target: number, { reach, weight, shrinkSmoothly }: Kernel) {
  const scale = source / target;
  const spread = shrinkSmoothly ? Math.max(1, scale) : 1;
  return Array.from({ length: target }, (_, i) => {
    const center = (i + 0.5) * scale - 0.5;
    const first = Math.max(0, Math.ceil(center - reach * spread));
    const last = Math.min(source - 1, Math.floor(center + reach * spread));
    const weights = Array.from({ length: last - first + 1 }, (_, k) => weight(Math.abs(first + k - center) / spread));
    const sum = weights.reduce((a, b) => a + b, 0);
    return { first, weights: weights.map((w) => w / sum) };
  });
}

/** Resizes pixels with `channels` values each. */
export function resize(data: ArrayLike<number>, width: number, height: number, newWidth: number, newHeight: number, kernel: Kernel, channels = 1) {
  const across = shares(width, newWidth, kernel);
  const down = shares(height, newHeight, kernel);
  // Pillow rounds to whole values between the two directions, OpenCV doesn't.
  const narrow = kernel.shrinkSmoothly ? new Uint8ClampedArray(newWidth * height * channels) : new Float32Array(newWidth * height * channels);
  for (let y = 0; y < height; y++)
    for (let x = 0; x < newWidth; x++) {
      const { first, weights } = across[x];
      for (let c = 0; c < channels; c++) {
        let sum = 0;
        for (let k = 0; k < weights.length; k++) sum += data[(y * width + first + k) * channels + c] * weights[k];
        narrow[(y * newWidth + x) * channels + c] = sum;
      }
    }
  const row = newWidth * channels;
  const out = new Uint8Array(row * newHeight);
  for (let y = 0; y < newHeight; y++) {
    const { first, weights } = down[y];
    for (let x = 0; x < row; x++) {
      let sum = 0;
      for (let k = 0; k < weights.length; k++) sum += narrow[(first + k) * row + x] * weights[k];
      out[y * row + x] = toByte(sum);
    }
  }
  return out;
}

export function toGray(rgba: ArrayLike<number>, width: number, height: number): Gray {
  const data = new Uint8Array(width * height);
  for (let i = 0; i < data.length; i++) data[i] = toByte(0.299 * rgba[4 * i] + 0.587 * rgba[4 * i + 1] + 0.114 * rgba[4 * i + 2]);
  return { data, width, height };
}

export function crop({ data, width }: Gray, left: number, top: number, right: number, bottom: number): Gray {
  const out = new Uint8Array((right - left) * (bottom - top));
  for (let y = top; y < bottom; y++) out.set(data.subarray(y * width + left, y * width + right), (y - top) * (right - left));
  return { data: out, width: right - left, height: bottom - top };
}

export type Point = [x: number, y: number];

/** Solves a set of linear equations; each row ends with its right-hand side. */
function solve(rows: number[][]) {
  const n = rows.length;
  for (let i = 0; i < n; i++) {
    let pivot = i;
    for (let r = i + 1; r < n; r++) if (Math.abs(rows[r][i]) > Math.abs(rows[pivot][i])) pivot = r;
    [rows[i], rows[pivot]] = [rows[pivot], rows[i]];
    for (let r = 0; r < n; r++) {
      if (r === i) continue;
      const f = rows[r][i] / rows[i][i];
      for (let c = i; c <= n; c++) rows[r][c] -= f * rows[i][c];
    }
  }
  return rows.map((row, i) => row[n] / row[i]);
}

/** Cuts out a tilted box and turns it upright. Corners start at the top left and go clockwise. */
export function straighten({ data, width, height }: Gray, corners: Point[]): Gray {
  const side = (a: number, b: number) => Math.trunc(Math.hypot(corners[a][0] - corners[b][0], corners[a][1] - corners[b][1]));
  const w = Math.max(side(2, 3), side(1, 0));
  const h = Math.max(side(1, 2), side(0, 3));
  if (w < 2 || h < 2) return { data: new Uint8Array(0), width: 0, height: 0 };
  const upright: Point[] = [[0, 0], [w - 1, 0], [w - 1, h - 1], [0, h - 1]];
  const m = solve(
    upright.flatMap(([x, y], i) => {
      const [u, v] = corners[i];
      return [
        [x, y, 1, 0, 0, 0, -x * u, -y * u, u],
        [0, 0, 0, x, y, 1, -x * v, -y * v, v],
      ];
    }),
  );
  const at = (x: number, y: number) => (x < 0 || y < 0 || x >= width || y >= height ? 0 : data[y * width + x]);
  const out = new Uint8Array(w * h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const d = m[6] * x + m[7] * y + 1;
      const u = (m[0] * x + m[1] * y + m[2]) / d;
      const v = (m[3] * x + m[4] * y + m[5]) / d;
      const [i, j] = [Math.floor(u), Math.floor(v)];
      const [p, q] = [u - i, v - j];
      out[y * w + x] = toByte((at(i, j) * (1 - p) + at(i + 1, j) * p) * (1 - q) + (at(i, j + 1) * (1 - p) + at(i + 1, j + 1) * p) * q);
    }
  return { data: out, width: w, height: h };
}
