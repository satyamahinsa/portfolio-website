// The same steps as the Python evaluation: the short side becomes `resized` pixels, then a middle square of `size` pixels is cut out.
// The arithmetic follows Pillow's bilinear resize, because the model was trained on its output and
// a browser's own drawImage gives slightly different pixels.

const BITS = 22; // Pillow keeps its weights as whole numbers with this many fractional bits
const STRIP = 256; // source rows read at a time, so a large photo never needs a canvas of its full size

type Axis = {
  from: number; // first source pixel that is needed
  to: number; // one past the last
  first: Int32Array; // for each output pixel: where its weights start, counted from `from`
  weights: Int32Array[];
};

/** Half goes to the even neighbor, as in Python. */
const roundHalfEven = (v: number) => (v % 1 === 0.5 ? 2 * Math.round(v / 2) : Math.round(v));

/** Which source pixels make up each of the middle `count` pixels after resizing `source` pixels to `target`. */
function axis(source: number, target: number, count: number): Axis {
  const scale = source / target;
  const reach = Math.max(scale, 1);
  const skipped = roundHalfEven((target - count) / 2);
  const starts: number[] = [];
  const weights: Int32Array[] = [];
  for (let i = 0; i < count; i++) {
    const center = (skipped + i + 0.5) * scale;
    const start = Math.max(0, Math.trunc(center - reach + 0.5));
    const end = Math.min(source, Math.trunc(center + reach + 0.5));
    const shares = Array.from({ length: end - start }, (_, k) => Math.max(0, 1 - Math.abs((start + k - center + 0.5) / reach)));
    const sum = shares.reduce((a, b) => a + b, 0);
    starts.push(start);
    weights.push(Int32Array.from(shares, (s) => Math.trunc(0.5 + (s / sum) * (1 << BITS))));
  }
  const from = starts[0];
  return { from, to: starts[count - 1] + weights[count - 1].length, first: Int32Array.from(starts, (s) => s - from), weights };
}

const toByte = (sum: number) => Math.min(255, Math.max(0, sum >> BITS));

/** `read` returns the RGBA pixels of a part of the photo. The answer is RGBA too, `size` by `size`. */
export function middleSquare(
  width: number,
  height: number,
  resized: number,
  size: number,
  read: (x: number, y: number, width: number, height: number) => ArrayLike<number>,
): Uint8ClampedArray<ArrayBuffer> {
  const short = Math.min(width, height);
  const target = (side: number) => (side === short ? resized : Math.trunc((resized * side) / short));
  const across = axis(width, target(width), size);
  const down = axis(height, target(height), size);

  // First every row gets narrower, then every column gets shorter.
  const columns = across.to - across.from;
  const rows = down.to - down.from;
  const narrow = new Uint8Array(rows * size * 3);
  for (let top = 0; top < rows; top += STRIP) {
    const lines = Math.min(STRIP, rows - top);
    const source = read(across.from, down.from + top, columns, lines);
    for (let y = 0; y < lines; y++)
      for (let x = 0; x < size; x++) {
        const weights = across.weights[x];
        let r = 1 << (BITS - 1), g = r, b = r;
        let at = (y * columns + across.first[x]) * 4;
        for (let k = 0; k < weights.length; k++, at += 4) {
          r += source[at] * weights[k];
          g += source[at + 1] * weights[k];
          b += source[at + 2] * weights[k];
        }
        const to = ((top + y) * size + x) * 3;
        narrow[to] = toByte(r);
        narrow[to + 1] = toByte(g);
        narrow[to + 2] = toByte(b);
      }
  }

  const square = new Uint8ClampedArray(size * size * 4);
  for (let y = 0; y < size; y++) {
    const weights = down.weights[y];
    for (let x = 0; x < size; x++) {
      const to = (y * size + x) * 4;
      for (let c = 0; c < 3; c++) {
        let sum = 1 << (BITS - 1);
        for (let k = 0, at = (down.first[y] * size + x) * 3 + c; k < weights.length; k++, at += size * 3) sum += narrow[at] * weights[k];
        square[to + c] = toByte(sum);
      }
      square[to + 3] = 255;
    }
  }
  return square;
}
