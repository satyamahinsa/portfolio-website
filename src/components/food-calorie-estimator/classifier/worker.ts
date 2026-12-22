import * as ort from "onnxruntime-web/wasm";
import { metadata, modelUrl, type Reply, type Request } from "./model";
import { middleSquare } from "./resize";

const { size: SIZE, resize: RESIZED, mean, std } = metadata;
const send = (reply: Reply) => self.postMessage(reply);

// More threads need headers that would cut the page off from other sites.
ort.env.wasm.numThreads = 1;

async function download(): Promise<Uint8Array> {
  const response = await fetch(modelUrl);
  if (!response.ok || !response.body) throw new Error(`The model answered with ${response.status}`);
  // A compressed answer reports its compressed length, which says nothing about progress.
  const total = response.headers.has("content-encoding") ? 0 : Number(response.headers.get("content-length"));
  const parts: Uint8Array[] = [];
  let received = 0;
  let shown = 0;
  send({ download: 0 });
  for (const reader = response.body.getReader(); ; ) {
    const { done, value } = await reader.read();
    if (done) break;
    parts.push(value);
    received += value.length;
    const share = total ? Math.floor((10 * received) / total) / 10 : 0;
    if (share > shown) send({ download: (shown = share) });
  }
  const bytes = new Uint8Array(received);
  parts.reduce((at, part) => (bytes.set(part, at), at + part.length), 0);
  return bytes;
}

let session: Promise<ort.InferenceSession> | undefined;

/** Fetched once, with the first photo. After a failure the next photo tries again. */
function getSession() {
  session ??= download()
    .then((bytes) => ort.InferenceSession.create(bytes, { executionProviders: ["wasm"] }))
    .catch((error) => {
      session = undefined;
      throw error;
    })
    .finally(() => send({ download: null }));
  return session;
}

/** The middle of the photo, upright. Color profiles are ignored, as they were in training. */
async function readPhoto(file: Blob) {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image", colorSpaceConversion: "none" });
  // willReadFrequently keeps the canvas off the graphics card; reading it back from there is slow.
  const pixels = middleSquare(bitmap.width, bitmap.height, RESIZED, SIZE, (x, y, w, h) => {
    const ctx = new OffscreenCanvas(w, h).getContext("2d", { willReadFrequently: true })!;
    ctx.fillStyle = "#ffffff"; // shows through transparent parts
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(bitmap, -x, -y);
    return ctx.getImageData(0, 0, w, h).data;
  });
  bitmap.close();
  return pixels;
}

/** Red, green, and blue as three separate layers, scaled the way the model expects. */
function toTensor(pixels: Uint8ClampedArray) {
  const area = SIZE * SIZE;
  const values = new Float32Array(3 * area);
  for (let i = 0; i < area; i++) for (let c = 0; c < 3; c++) values[c * area + i] = (pixels[4 * i + c] / 255 - mean[c]) / std[c];
  return new ort.Tensor("float32", values, [1, 3, SIZE, SIZE]);
}

async function answer({ id, file }: Request): Promise<Reply> {
  let began = performance.now();
  const pixels = await readPhoto(file).catch(() => null);
  if (!pixels) return { id, ok: false, failed: "photo" };
  const reading = performance.now() - began;
  try {
    const model = await getSession();
    began = performance.now();
    const { probs } = await model.run({ image: toTensor(pixels) });
    return { id, ok: true, probabilities: Array.from(probs.data as Float32Array), ms: reading + performance.now() - began };
  } catch {
    return { id, ok: false, failed: "model" };
  }
}

// One photo at a time, so replacing a photo quickly never fills the memory of a phone.
let last: Promise<void> = Promise.resolve();
self.onmessage = (event: MessageEvent<Request>) => {
  last = last.then(async () => send(await answer(event.data)));
};
