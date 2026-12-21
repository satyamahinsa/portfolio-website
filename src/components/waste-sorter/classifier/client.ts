"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { metadata } from "./model";
import { rank } from "./prediction";
import type { Prediction, Reply, Request } from "./types";

export type Classify = (file: Blob) => Promise<Prediction>;

const PROBLEMS = {
  photo: "This file can't be read as a photo.",
  model: "The model couldn't be loaded. Check your connection and try again.",
};

function createClassifier(onDownload: (share: number | null) => void) {
  const worker = new Worker(new URL("./worker.ts", import.meta.url), { type: "module" });
  const waiting = new Map<number, { resolve: (p: Prediction) => void; reject: (e: Error) => void }>();
  let nextId = 0;

  const failAll = (message: string) => {
    waiting.forEach(({ reject }) => reject(new Error(message)));
    waiting.clear();
  };
  worker.onmessage = ({ data }: MessageEvent<Reply>) => {
    if ("download" in data) return onDownload(data.download);
    const request = waiting.get(data.id);
    waiting.delete(data.id);
    if (!request) return;
    if (data.ok) {
      const { probabilities, crop, width, height, ms } = data;
      request.resolve({ ...rank(probabilities, metadata), crop, width, height, ms });
    } else request.reject(new Error(PROBLEMS[data.failed]));
  };
  worker.onerror = () => failAll("The classifier stopped working. Reload the page to try again.");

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
 * Classifies photos in a Web Worker. The worker and the model are only fetched with the first photo.
 * `download` is the share of the model that has arrived, or null when nothing is loading.
 */
export function useClassifier(): { classify: Classify; download: number | null } {
  const [download, setDownload] = useState<number | null>(null);
  const classifier = useRef<ReturnType<typeof createClassifier> | null>(null);
  useEffect(
    () => () => {
      classifier.current?.dispose();
      classifier.current = null;
    },
    [],
  );
  const classify = useCallback<Classify>((file) => (classifier.current ??= createClassifier(setDownload)).classify(file), []);
  return { classify, download };
}

/** What to say while the model is on its way. */
export const downloadText = (share: number) => `Getting the model${share ? `, ${Math.round(share * 100)}%` : "…"}`;
