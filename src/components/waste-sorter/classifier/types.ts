export type Metadata = {
  name: string;
  version: string;
  labels: string[]; // in the order of the model's outputs
  input_size: number;
  mean: number[];
  std: number[];
  temperature: number; // makes the confidence honest
  threshold: number; // below this, a photo goes to the Unsure bin
  sha256: string; // of model.onnx
};

export type ClassScore = {
  label: string;
  precision: number;
  recall: number;
  f1: number;
  photos: number; // test photos of this category
  confused_with: string | null;
  confused_photos: number;
};

export type Evaluation = {
  photos: number;
  correct: number;
  macro_f1: number;
  field: { photos: number; correct: number } | null; // phone photos taken for this project
  per_class: ClassScore[];
};

export type Score = { label: string; p: number };

export type Prediction = {
  scores: Score[]; // highest first
  sure: boolean;
  crop: Blob; // the square the model looked at
  width: number;
  height: number;
  ms: number;
};

export type Request = { id: number; file: Blob };
export type Reply =
  | { id: number; ok: true; probabilities: number[]; crop: Blob; width: number; height: number; ms: number }
  | { id: number; ok: false; failed: "photo" | "model" }
  | { download: number | null }; // share of the model that has arrived, or null once it is ready
