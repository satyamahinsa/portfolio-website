import evaluationFile from "../../../../public/models/waste-sorter/evaluation.json";
import metadataFile from "../../../../public/models/waste-sorter/model-metadata.json";
import type { Evaluation, Metadata } from "./types";

// All three files in public/models/waste-sorter are written by notebook 04. Replace them together.
export const metadata: Metadata = metadataFile;
export const evaluation: Evaluation = evaluationFile;

const exact = (share: number) => `${(share * 100).toFixed(1)}%`;

/** The headline numbers of an evaluation as text, with one decimal. */
export const headline = (e: Evaluation) => ({
  accuracy: exact(e.correct / e.photos),
  macroF1: exact(e.macro_f1),
  photos: e.photos.toLocaleString("en"),
  correct: e.correct.toLocaleString("en"),
});
export const results = headline(evaluation);

/** The fingerprint makes browsers fetch a new model instead of reusing an old one. */
export const modelUrl = `/models/waste-sorter/model.onnx?v=${metadata.sha256.slice(0, 12)}`;
