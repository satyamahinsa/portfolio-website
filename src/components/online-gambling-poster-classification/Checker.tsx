"use client";

import { useEffect, useRef, useState } from "react";
import { CircleAlert, ImageUp, LoaderCircle, LockKeyhole } from "lucide-react";
import { isGambling } from "./answer";
import { Poster } from "./Poster";
import { UserError, useReader } from "./reader/client";
import type { Word } from "./reader/clean";
import { posterDownload, type Progress } from "./reader/model";
import type { Point } from "./reader/pixels";
import { Verdict } from "./Verdict";
import { CleanWords, ReadWords } from "./Words";

const MAX_BYTES = 30 * 1024 * 1024; // phone photos rarely exceed this
const ACCEPT = "image/jpeg,image/png,image/webp";
const WORD_STEP = 0.05; // seconds between two cleaned words

type Seen = { boxes?: Point[][]; texts: string[]; words?: Word[]; p?: number | null; ms?: number };

function Step({ number, name, on, height, children }: { height: string; number: number; name: string; on: boolean; children: React.ReactNode }) {
  return (
    <li className="grid grid-cols-[2.125rem_minmax(0,1fr)] gap-3.5">
      <span
        className={`grid size-[2.125rem] place-items-center rounded-full text-sm font-semibold transition-colors duration-300 ${on ? "bg-accent text-accent-fg" : "bg-surface-2 text-muted"}`}
      >
        {number}
      </span>
      <div>
        <h3 className={`text-base leading-[2.125rem] font-semibold transition-colors ${on ? "" : "text-muted"}`}>{name}</h3>
        <div className={`${height} text-sm leading-relaxed text-muted`}>{children}</div>
      </div>
    </li>
  );
}

/** The visitor uploads a poster and follows how the model gets to its answer. */
export function Checker() {
  const [image, setImage] = useState<string>();
  const [seen, setSeen] = useState<Seen>({ texts: [] });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [dragging, setDragging] = useState(false);
  const { read, download } = useReader();
  const run = useRef(0); // ignores news about a poster that was already replaced
  const input = useRef<HTMLInputElement>(null);
  const poster = useRef<HTMLDivElement>(null);
  useEffect(() => () => void (image && URL.revokeObjectURL(image)), [image]);
  useEffect(() => () => void run.current++, []);

  const start = async (file: File | undefined) => {
    if (!file) return;
    const mine = ++run.current;
    const current = () => mine === run.current;
    const tell = (progress: Progress) => {
      if (!current()) return;
      setSeen((s) => {
        if (progress.step === "found") return { ...s, boxes: progress.boxes };
        if (progress.step === "read") return { ...s, texts: [...s.texts, progress.text] };
        return { ...s, words: progress.words, p: progress.p, ms: progress.ms };
      });
    };
    setImage(URL.createObjectURL(file));
    setSeen({ texts: [] });
    setError("");
    setBusy(true);
    try {
      if (file.size > MAX_BYTES) throw new UserError("That image is over 30 MB. Try a smaller one.");
      await read(file, tell);
    } catch (e) {
      if (current()) {
        setImage(undefined);
        setError(e instanceof UserError ? e.message : "Something went wrong. Try again.");
      }
    }
    if (current()) setBusy(false);
  };
  const choose = () => input.current?.click();

  const { boxes, texts, words, p } = seen;
  const looking = busy && !boxes && download === null;
  const corrected = words?.filter((w) => w.change === "corrected").length ?? 0;
  const answerDelay = words ? Math.min(words.length, 60) * WORD_STEP + 0.4 : 0;
  const notes = [
    corrected ? `It corrected ${corrected === 1 ? "one misread word" : `${corrected} misread words`} first.` : "",
    seen.ms ? `Reading it took ${(seen.ms / 1000).toFixed(1)} s on your device.` : "",
  ];

  return (
    <section id="try" aria-label="Check a poster" className="scroll-mt-24">
      <div
        // The size never changes, whatever the poster looks like or says.
        className={`grid grid-rows-[27rem_50rem] overflow-hidden rounded-[1.75rem] border bg-surface lg:h-[45rem] lg:grid-cols-[26rem_minmax(0,1fr)] lg:grid-rows-1 ${dragging ? "border-accent" : "border-line"}`}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          start(e.dataTransfer.files[0]);
        }}
      >
        <div className="flex min-h-0 flex-col justify-center bg-surface-2 p-5 sm:p-7">
          <input
            ref={input}
            type="file"
            accept={ACCEPT}
            aria-label="Poster file"
            tabIndex={-1}
            className="sr-only"
            onChange={(e) => {
              start(e.target.files?.[0]);
              e.target.value = ""; // lets the same poster be chosen again
            }}
          />
          {image ? (
            <Poster
              key={image}
              ref={poster}
              className="mx-auto w-fit max-w-full"
              scanning={looking}
              boxes={boxes}
              boxDelay={0.4}
              answer={p === undefined || p === null ? undefined : isGambling(p)}
              stampDelay={answerDelay}
            >
              {/* A local object URL: next/image can't optimize it and it must not leave the browser. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={image} alt="Your poster" className="block max-h-[23rem] min-h-24 max-w-full lg:max-h-[41rem]" />
            </Poster>
          ) : (
            <button
              type="button"
              onClick={choose}
              className={`flex w-full flex-1 flex-col items-center justify-center rounded-[1.35rem] border-2 border-dashed bg-surface px-6 py-10 text-center transition-colors hover:border-accent ${dragging ? "border-accent" : "border-line"}`}
            >
              <span className="grid size-14 place-items-center rounded-full bg-accent-soft text-accent">
                <ImageUp className="size-6" aria-hidden />
              </span>
              <span className="mt-5 text-lg font-semibold">Upload a poster</span>
              <span className="mt-1.5 text-sm text-muted">Choose an image or drop it here. JPEG, PNG, or WebP.</span>
              <span className="mt-5 max-w-72 text-[13px] leading-normal text-muted">
                The first poster loads the models once ({posterDownload}). Finding the text can take from a few seconds to half a minute.
              </span>
            </button>
          )}
        </div>

        <div className="flex min-h-0 min-w-0 flex-col overflow-y-auto p-5 sm:p-7">
          {error && (
            <p role="alert" className="mb-6 flex items-start gap-3 rounded-2xl border border-line bg-bg p-4">
              <CircleAlert className="mt-0.5 size-5 shrink-0 text-amber-800 dark:text-amber-300" aria-hidden />
              {error}
            </p>
          )}
          {download !== null && (
            <div role="status" className="mb-6 rounded-2xl bg-accent-soft p-4">
              <p className="flex items-center gap-2.5 font-medium">
                <LoaderCircle className="size-4 text-accent motion-safe:animate-spin" aria-hidden /> Getting the models, {Math.round(download * 100)}%
              </p>
              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-surface">
                <div className="h-full bg-accent transition-[width]" style={{ width: `${download * 100}%` }} />
              </div>
            </div>
          )}
          <ol className="space-y-4">
            <Step number={1} height="min-h-12 lg:min-h-8" name="Find the text" on={!!boxes}>
              {boxes
                ? `${boxes.length} ${boxes.length === 1 ? "line" : "lines"} of text found.`
                : looking
                  ? "EasyOCR is looking for text. This is the slowest step."
                  : "EasyOCR draws a box around every line of text."}
            </Step>
            <Step number={2} height="h-21" name="Read it" on={texts.length > 0}>
              {texts.length > 0 && boxes ? <ReadWords texts={texts} boxes={boxes} poster={poster} done={!!words} /> : "Every line is turned into words."}
            </Step>
            <Step number={3} height="h-21" name="Clean it up" on={!!words?.length}>
              {words?.length ? <CleanWords words={words} step={WORD_STEP} /> : "Common misreadings are corrected. Links, symbols, and stray numbers are removed."}
            </Step>
            <Step number={4} height="" name="Classify it" on={p !== undefined && p !== null}>
              {p === undefined && "XLM-RoBERTa decides whether the words come from a gambling ad."}
            </Step>
          </ol>
          <div aria-live="polite" className="mt-3 flex flex-1 flex-col">
            {p !== undefined ? (
              <Verdict p={p} delay={answerDelay} note={notes.filter(Boolean).join(" ")} />
            ) : (
              <p className="grid min-h-24 flex-1 place-items-center rounded-[1.25rem] border border-dashed border-line p-5 text-center text-sm text-muted">
                The answer appears here.
              </p>
            )}
          </div>
          {image && !busy && (
            <button
              type="button"
              onClick={choose}
              className="mt-4 inline-flex min-h-12 items-center gap-2 self-start rounded-full bg-accent px-6 text-[15px] font-medium text-accent-fg transition-transform hover:scale-[1.02]"
            >
              <ImageUp className="size-4" aria-hidden /> Check another poster
            </button>
          )}
        </div>
      </div>
      <p className="mt-5 flex items-center justify-center gap-2 text-center text-sm text-muted">
        <LockKeyhole className="size-4 shrink-0" aria-hidden /> Everything runs on your device. Your poster is never uploaded.
      </p>
    </section>
  );
}
