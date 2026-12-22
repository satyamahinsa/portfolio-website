import metadata from "../../../../public/models/food-calorie-estimator/model.json";

// model.onnx and model.json are models/classifier.onnx and .json of the food-calorie-estimator project. Replace them together.
export { metadata };

/** The fingerprint makes browsers fetch a new model instead of reusing an old one. */
export const modelUrl = `/models/food-calorie-estimator/model.onnx?v=${metadata.sha256.slice(0, 12)}`;

export type Request = { id: number; file: Blob };
export type Reply =
  | { id: number; ok: true; probabilities: number[]; ms: number }
  | { id: number; ok: false; failed: "photo" | "model" }
  | { download: number | null }; // share of the model that has arrived, or null once it is ready
