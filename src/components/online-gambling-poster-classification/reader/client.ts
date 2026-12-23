"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Progress, Reply, Request } from "./model";

/** An error whose message can be shown to the visitor as is. */
export class UserError extends Error {}

const PROBLEMS = {
  photo: "That file isn't an image this browser can open. Use a JPEG, PNG, or WebP.",
  model: "The models couldn't be loaded or run here. Check your connection and try again, or use a computer.",
};

type Job = { tell: (progress: Progress) => void; reject: (error: Error) => void };

function createReader(onDownload: (share: number | null) => void) {
  const worker = new Worker(new URL("./worker.ts", import.meta.url), { type: "module" });
  const jobs = new Map<number, Job>();
  let nextId = 0;

  const failAll = (message: string) => {
    jobs.forEach(({ reject }) => reject(new UserError(message)));
    jobs.clear();
  };
  worker.onmessage = ({ data }: MessageEvent<Reply>) => {
    if ("download" in data) return onDownload(data.download);
    const job = jobs.get(data.id);
    if (!job) return;
    if (data.step === "failed") job.reject(new UserError(PROBLEMS[data.reason]));
    else job.tell(data);
    if (data.step === "failed" || data.step === "done") jobs.delete(data.id);
  };
  worker.onerror = () => failAll("The reader stopped working. Reload the page to try again.");

  return {
    start: (poster: Blob, job: Job) => {
      const id = nextId++;
      jobs.set(id, job);
      worker.postMessage({ id, poster } satisfies Request);
    },
    dispose: () => {
      worker.terminate();
      failAll("The page was closed.");
    },
  };
}

/**
 * Reads a poster in a Web Worker, so it never leaves the device. The worker and the models are only fetched
 * the first time. `download` is the share of the models that has arrived, or null when nothing is loading.
 */
export function useReader() {
  const [download, setDownload] = useState<number | null>(null);
  const reader = useRef<ReturnType<typeof createReader> | null>(null);
  useEffect(
    () => () => {
      reader.current?.dispose();
      reader.current = null;
    },
    [],
  );
  const read = useCallback((poster: Blob, tell: (progress: Progress) => void) => {
    reader.current ??= createReader(setDownload);
    return new Promise<Extract<Progress, { step: "done" }>>((resolve, reject) =>
      reader.current!.start(poster, {
        tell: (progress) => {
          tell(progress);
          if (progress.step === "done") resolve(progress);
        },
        reject,
      }),
    );
  }, []);
  return { read, download };
}
