// Prepares a cut-out line of text for EasyOCR's reader (latin_g2) and turns its answer into letters.
// This follows recognition.py and get_image_list in EasyOCR 1.7.2.
import { bicubic, linear, resize, type Gray } from "./pixels";

const HEIGHT = 64;
export const RETRY_BELOW = 0.05; // lines read with less confidence are read again with more contrast
const CONTRAST = 0.7;

/** Every line is 64 pixels high. The rest of the width is filled with its last column. */
export function toLine({ data, width, height }: Gray, contrast = false): { values: Float32Array; width: number } | null {
  if (!width || !height) return null;
  const upright = width >= height;
  const ratio = upright ? width / height : height / width;
  const long = Math.trunc(HEIGHT * ratio);
  const [w, h] = upright ? [long, HEIGHT] : [HEIGHT, long];
  let pixels: Uint8Array = resize(data, width, height, w, h, linear);
  if (contrast) pixels = addContrast(pixels);
  const full = Math.ceil(ratio) * HEIGHT;
  const used = Math.min(full, Math.ceil((HEIGHT * w) / h));
  if (used !== w || h !== HEIGHT) pixels = resize(pixels, w, h, used, HEIGHT, bicubic);
  const values = new Float32Array(full * HEIGHT);
  for (let y = 0; y < HEIGHT; y++) for (let x = 0; x < full; x++) values[y * full + x] = pixels[y * used + Math.min(x, used - 1)] / 127.5 - 1;
  return { values, width: full };
}

function addContrast(pixels: Uint8Array) {
  const sorted = Uint8Array.from(pixels).sort();
  const percentile = (share: number) => {
    const at = share * (sorted.length - 1);
    const low = Math.floor(at);
    return sorted[low] + (at - low) * (sorted[Math.min(low + 1, sorted.length - 1)] - sorted[low]);
  };
  const [high, low] = [percentile(0.9), percentile(0.1)];
  if ((high - low) / Math.max(10, high + low) >= CONTRAST) return pixels;
  const ratio = 200 / Math.max(10, high - low);
  return pixels.map((v) => Math.min(255, Math.max(0, (v - low + 25) * ratio)));
}

/** `scores` has one row per step from left to right, with a score for "nothing" and one for each character. */
export function toText(scores: Float32Array, characters: string, allowed: Set<string>): { text: string; confidence: number } {
  const count = characters.length + 1;
  let text = "";
  let previous = -1;
  let product = 1;
  let letters = 0;
  for (let at = 0; at < scores.length; at += count) {
    let best = 0;
    let sum = 0;
    let top = -Infinity;
    for (let i = 0; i < count; i++) top = Math.max(top, scores[at + i]);
    for (let i = 0; i < count; i++) {
      if (i && !allowed.has(characters[i - 1])) continue;
      sum += Math.exp(scores[at + i] - top);
      if (scores[at + i] > scores[at + best]) best = i;
    }
    if (best) {
      product *= Math.exp(scores[at + best] - top) / sum;
      letters++;
      if (best !== previous) text += characters[best - 1];
    }
    previous = best;
  }
  return { text, confidence: letters ? product ** (2 / Math.sqrt(letters)) : 0 };
}
