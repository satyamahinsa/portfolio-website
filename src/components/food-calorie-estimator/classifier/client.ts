"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { metadata, type Reply, type Request } from "./model";

export type Prediction = {
  guesses: { class_id: string; p: number }[]; // the top three, most likely first
  sure: boolean;
  ms: number; // reading the photo and running the model, without the download
};

/** An error whose message can be shown to the visitor as is. */
export class UserError extends Error {}

const PROBLEMS = {
  photo: "That file isn't a photo this browser can open. Use a JPEG, PNG, or WebP.",
  model: "The model couldn't be loaded. Check your connection and try again.",
};

function topThree(probabilities: number[]) {
  const guesses = probabilities.map((p, i) => ({ class_id: metadata.names[i], p }));
  return guesses.sort((a, b) => b.p - a.p).slice(0, 3);
}

function createClassifier(onDownload: (share: number | null) => void) {
  const worker = new Worker(new URL("./worker.ts", import.meta.url), { type: "module" });
  const waiting = new Map<number, { resolve: (p: Prediction) => void; reject: (e: Error) => void }>();
  let nextId = 0;

  const failAll = (message: string) => {
    waiting.forEach(({ reject }) => reject(new UserError(message)));
    waiting.clear();
  };
  worker.onmessage = ({ data }: MessageEvent<Reply>) => {
    if ("download" in data) return onDownload(data.download);
    const request = waiting.get(data.id);
    waiting.delete(data.id);
    if (!request) return;
    if (!data.ok) return request.reject(new UserError(PROBLEMS[data.failed]));
    const guesses = topThree(data.probabilities);
    request.resolve({ guesses, sure: guesses[0].p >= metadata.threshold, ms: data.ms });
  };
  worker.onerror = () => failAll("The model stopped working. Reload the page to try again.");

  return {
    classify: (file: Blob) =>
      new Promise<Prediction>((resolve, reject) => {
        const request: Request = { id: nextId++, file };
        waiting.set(request.id, { resolve, reject });
        worker.postMessage(request);
      }),
    dispose: () => {
      worker.terminate();
      failAll("The page was closed.");
    },
  };
}

/**
 * Names the dish in a photo, in a Web Worker, so the photo never leaves the device. The worker and the model are only
 * fetched with the first photo. `download` is the share of the model that has arrived, or null when nothing is loading.
 */
export function useClassifier() {
  const [download, setDownload] = useState<number | null>(null);
  const classifier = useRef<ReturnType<typeof createClassifier> | null>(null);
  useEffect(
    () => () => {
      classifier.current?.dispose();
      classifier.current = null;
    },
    [],
  );
  const classify = useCallback((file: Blob) => (classifier.current ??= createClassifier(setDownload)).classify(file), []);
  return { classify, download };
}
