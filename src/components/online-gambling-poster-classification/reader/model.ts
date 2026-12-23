import metadata from "../../../../public/models/online-gambling-poster-classification/model.json";
import type { Word } from "./clean";
import type { Point } from "./pixels";

// The model files are written by tests/online-gambling-poster-classification/export_models.py. Replace them together.
export { metadata };

export type Part = keyof typeof metadata.files;

/** Cloudflare serves files up to 25 MiB, so the classifier comes in pieces. The fingerprint makes browsers fetch a new model. */
export const fileUrls = (part: Part) =>
  metadata.files[part].names.map((name) => `/models/online-gambling-poster-classification/${name}?v=${metadata.files[part].sha256.slice(0, 12)}`);

const RUNTIME = 18e6; // the program that runs the models: 15 MB, or 18 MB with the graphics card
const total = Object.values(metadata.files).reduce((sum, file) => sum + file.bytes, RUNTIME);
export const posterDownload = `about ${Math.round(total / 1e7) * 10} MB`;

export type Request = { id: number; poster: Blob };
/** What the worker reports while it works. `p` is the chance that the text comes from a gambling ad, or null without any text. */
export type Progress =
  | { step: "found"; boxes: Point[][] }
  | { step: "read"; box: number; text: string }
  | { step: "done"; words: Word[]; p: number | null; ms: number };
export type Reply = ({ id: number } & (Progress | { step: "failed"; reason: "photo" | "model" })) | { download: number | null };
