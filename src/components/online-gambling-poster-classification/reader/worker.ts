// Reads a poster in the same steps as the desktop app: find the text, read it, clean it, classify it. Nothing leaves the device.
import type { InferenceSession, Tensor } from "onnxruntime-web/wasm";
import { findWords, joinWords } from "./boxes";
import { clean, joined } from "./clean";
import { RETRY_BELOW, toLine, toText } from "./letters";
import { fileUrls, metadata, type Part, type Progress, type Reply, type Request } from "./model";
import { crop, linear, resize, straighten, toGray, type Gray, type Point } from "./pixels";
import { createTokenizer } from "./tokenizer";

const LARGEST = 2560; // bigger photos are made smaller first, as in the desktop app
const { canvas: CANVAS, mean: MEAN, std: STD, characters } = metadata;
const allowed = new Set(metadata.allowed);
const send = (reply: Reply) => self.postMessage(reply);

type Runtime = typeof import("onnxruntime-web/wasm");

/** Finding the text is slow on the processor, so it runs on the graphics card in browsers that allow it. */
async function loadRuntime(): Promise<{ ort: Runtime; gpu: boolean }> {
  const gpu = "Suspending" in WebAssembly && "gpu" in navigator && !!(await (navigator.gpu as { requestAdapter(): Promise<unknown> }).requestAdapter().catch(() => null));
  const ort = (gpu ? await import("onnxruntime-web/jspi") : await import("onnxruntime-web/wasm")) as Runtime;
  ort.env.wasm.numThreads = 1; // more threads need headers that would cut the page off from other sites
  return { ort, gpu };
}
let runtime: ReturnType<typeof loadRuntime> | undefined;
const getRuntime = () =>
  (runtime ??= loadRuntime().catch((error) => {
    runtime = undefined;
    throw error;
  }));

const files = new Map<Part, Promise<Uint8Array>>();
const progress = new Map<Part, number>();

/** Shares of a download are counted over every file the visitor is waiting for. */
function report() {
  let total = 0;
  let received = 0;
  progress.forEach((bytes, part) => {
    total += metadata.files[part].bytes;
    received += bytes;
  });
  send({ download: total ? Math.min(1, received / total) : null });
}

async function download(part: Part) {
  const bytes = new Uint8Array(metadata.files[part].bytes);
  let at = 0;
  let shown = 0;
  for (const url of fileUrls(part)) {
    const response = await fetch(url);
    if (!response.ok || !response.body) throw new Error(`${url} answered with ${response.status}`);
    for (const reader = response.body.getReader(); ; ) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes.set(value, at);
      at += value.length;
      progress.set(part, at);
      if (at - shown > 1e6) {
        shown = at;
        report();
      }
    }
  }
  if (at !== bytes.length) throw new Error(`${part} is incomplete`);
  return bytes;
}

/** Fetches each file once. After a failure the next try starts over. */
async function getFiles(parts: Part[]) {
  const missing = parts.filter((part) => !files.has(part));
  if (!missing.length) return Promise.all(parts.map((part) => files.get(part)!));
  missing.forEach((part) => progress.set(part, 0));
  report();
  missing.forEach((part) => files.set(part, download(part)));
  try {
    return await Promise.all(parts.map((part) => files.get(part)!));
  } catch (error) {
    parts.forEach((part) => files.delete(part));
    throw error;
  } finally {
    progress.clear();
    report();
  }
}

const sessions = new Map<Part, InferenceSession>();
async function getSession(part: Part) {
  const ready = sessions.get(part);
  if (ready) return ready;
  const [bytes] = await getFiles([part]);
  const { ort, gpu } = await getRuntime();
  const create = (provider: string) => ort.InferenceSession.create(bytes, { executionProviders: [provider], logSeverityLevel: 3 });
  const session = part === "detector" && gpu ? await create("webgpu").catch(() => create("wasm")) : await create("wasm");
  sessions.set(part, session);
  files.set(part, Promise.resolve(new Uint8Array(0))); // the session has its own copy
  return session;
}

async function run(part: Part, name: string, values: Float32Array | BigInt64Array, shape: number[]) {
  const session = await getSession(part);
  const { ort } = await getRuntime();
  const input = (values instanceof Float32Array ? new ort.Tensor("float32", values, shape) : new ort.Tensor("int64", values, shape)) as Tensor;
  const output = Object.values(await session.run({ [name]: input }))[0];
  return { values: output.data as Float32Array, shape: output.dims };
}

type Photo = { rgba: Uint8ClampedArray; gray: Gray };

async function readPhoto(file: Blob): Promise<Photo> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image", colorSpaceConversion: "none" });
  const scale = Math.min(1, LARGEST / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));
  const ctx = new OffscreenCanvas(width, height).getContext("2d", { willReadFrequently: true })!;
  ctx.fillStyle = "#ffffff"; // shows through transparent parts
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  const rgba = ctx.getImageData(0, 0, width, height).data;
  return { rgba, gray: toGray(rgba, width, height) };
}

async function findLines({ rgba, gray: { width, height } }: Photo) {
  const ratio = Math.min(1, CANVAS / Math.max(width, height));
  const [w, h] = [Math.max(1, Math.trunc(width * ratio)), Math.max(1, Math.trunc(height * ratio))];
  const small = resize(rgba, width, height, w, h, linear, 4);
  const [fullW, fullH] = [Math.ceil(w / 32) * 32, Math.ceil(h / 32) * 32];
  const area = fullW * fullH;
  const input = new Float32Array(3 * area);
  for (let c = 0; c < 3; c++) {
    input.fill(-MEAN[c] / STD[c], c * area, (c + 1) * area); // black around the poster
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) input[c * area + y * fullW + x] = (small[(y * w + x) * 4 + c] / 255 - MEAN[c]) / STD[c];
  }
  const { values, shape } = await run("detector", "image", input, [1, 3, fullH, fullW]);
  const words = findWords(values, shape[2], shape[1]);
  // The maps are half as wide as the input.
  return joinWords(words.map((box) => box.map(([x, y]): Point => [Math.trunc((2 * x) / ratio), Math.trunc((2 * y) / ratio)])));
}

async function readLine(cut: Gray) {
  const attempt = async (contrast: boolean) => {
    const line = toLine(cut, contrast);
    if (!line) return { text: "", confidence: 0 };
    const { values } = await run("reader", "image", line.values, [1, 1, 64, line.width]);
    return toText(values, characters, allowed);
  };
  const first = await attempt(false);
  if (first.confidence >= RETRY_BELOW) return first.text;
  const second = await attempt(true);
  return first.confidence > second.confidence ? first.text : second.text;
}

let tokenize: ReturnType<typeof createTokenizer> | undefined;
async function classify(text: string) {
  tokenize ??= createTokenizer(new TextDecoder().decode((await getFiles(["vocabulary"]))[0]));
  const ids = tokenize(text);
  return (await run("classifier", "ids", BigInt64Array.from(ids, BigInt), [1, ids.length])).values[0];
}

async function readPoster(photo: Photo, tell: (progress: Progress) => void) {
  const { gray } = photo;
  const { flat, tilted } = await findLines(photo);
  const inside = (v: number, size: number) => Math.min(Math.max(v, 0), size);
  const lines = [
    ...flat.map(([left, right, top, bottom]) => {
      const [l, r, t, b] = [inside(left, gray.width), inside(right, gray.width), inside(top, gray.height), inside(bottom, gray.height)];
      return { corners: [[l, t], [r, t], [r, b], [l, b]] as Point[], cut: () => crop(gray, l, t, r, b) };
    }),
    ...tilted.map((corners) => ({ corners, cut: () => straighten(gray, corners) })),
  ];
  tell({ step: "found", boxes: lines.map((line) => line.corners.map(([x, y]): Point => [x / gray.width, y / gray.height])) });
  const texts: string[] = [];
  for (const [box, line] of lines.entries()) {
    texts.push(await readLine(line.cut()));
    tell({ step: "read", box, text: texts[box] });
  }
  return texts.join(" ");
}

async function answer({ id, poster }: Request) {
  const tell = (progress: Progress) => send({ id, ...progress });
  const photo = await readPhoto(poster).catch(() => null);
  if (!photo) return send({ id, step: "failed", reason: "photo" });
  try {
    await getFiles(["detector", "reader", "classifier", "vocabulary"]);
    const began = performance.now();
    const words = clean(await readPoster(photo, tell));
    const text = joined(words);
    const p = text ? await classify(text) : null;
    tell({ step: "done", words, p, ms: performance.now() - began });
  } catch (error) {
    console.error(error);
    send({ id, step: "failed", reason: "model" });
  }
}

// One request at a time, so replacing a poster quickly never fills the memory of a phone.
let last: Promise<void> = Promise.resolve();
self.onmessage = (event: MessageEvent<Request>) => {
  last = last.then(() => answer(event.data));
};
