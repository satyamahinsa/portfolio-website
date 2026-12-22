"use client";

import { useEffect, useReducer, useRef, useState } from "react";
import { CircleAlert, FastForward, LoaderCircle, Plus, RotateCcw } from "lucide-react";
import { AnimatePresence, motion, useAnimate, useReducedMotion } from "motion/react";
import { Bin, BinRow, UNSURE, title } from "../bins";
import { downloadText, type Classify } from "../classifier/client";
import { problemWith } from "../classifier/files";
import { metadata } from "../classifier/model";
import { CameraButton } from "../Camera";
import { PhotoButton, PhotoPicker, quietButton } from "../PhotoPicker";
import { Contents } from "./Contents";
import { Flyer } from "./Flyer";
import { MAX_PHOTOS, reducer, type Item } from "./state";

const bins = [...metadata.labels, UNSURE];
const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));
const photos = (n: number) => `${n} ${n === 1 ? "photo" : "photos"}`;

/** Bounces its content each time the count goes up. */
function Bounce({ count, still, children }: { count: number; still: boolean; children: React.ReactNode }) {
  const [scope, animate] = useAnimate<HTMLSpanElement>();
  const before = useRef(count);
  useEffect(() => {
    if (count > before.current && !still) animate(scope.current, { scaleX: [1.12, 1], scaleY: [0.9, 1] }, { type: "spring", stiffness: 500, damping: 14 });
    before.current = count;
  }, [animate, count, scope, still]);
  return (
    <span ref={scope} className="block origin-bottom">
      {children}
    </span>
  );
}

/** Sorts up to 50 photos, one after the other. Everything lives in memory, so a reload clears it. */
export function AutoSort({ classify, download }: { classify: Classify; download: number | null }) {
  const [items, dispatch] = useReducer(reducer, []);
  const [leftOut, setLeftOut] = useState(0);
  const [skipping, setSkipping] = useState(false);
  const [opened, setOpened] = useState<string | null>(null);
  const reducedMotion = useReducedMotion();

  const queue = useRef<{ id: number; file: File }[]>([]);
  const running = useRef(false);
  const total = useRef(0);
  const nextId = useRef(0);
  const oldest = useRef(0); // photos before this id belong to a batch that was cleared
  const instant = useRef(false);
  const urls = useRef<string[]>([]);
  const binButtons = useRef(new Map<string, HTMLElement>());

  const keep = (blob: Blob) => {
    const url = URL.createObjectURL(blob);
    urls.current.push(url);
    return url;
  };
  const forget = () => {
    queue.current = [];
    total.current = 0;
    oldest.current = nextId.current;
    instant.current = false;
    urls.current.forEach((url) => URL.revokeObjectURL(url));
    urls.current = [];
  };
  useEffect(() => forget, []);

  const run = async () => {
    if (running.current) return;
    running.current = true;
    for (let job = queue.current.shift(); job; job = queue.current.shift()) {
      const { id, file } = job;
      dispatch({ type: "checking", id });
      try {
        const prediction = await classify(file);
        if (id < oldest.current) continue;
        dispatch({ type: "predicted", id, prediction, url: keep(prediction.crop) });
        if (instant.current || reducedMotion) dispatch({ type: "landed", id });
        else await wait(Math.min(700, 9000 / total.current)); // flights overlap, so 50 photos don't take minutes
      } catch (error) {
        dispatch({ type: "failed", id, error: (error as Error).message });
      }
    }
    running.current = false;
  };

  const add = (files: File[]) => {
    const taken = files.slice(0, MAX_PHOTOS - total.current);
    setLeftOut(files.length - taken.length);
    if (taken.length === 0) return;
    total.current += taken.length;
    setOpened(null);
    const added = taken.map((file): Item => {
      const id = nextId.current++;
      const error = problemWith(file);
      if (error) return { id, name: file.name, url: "", status: "failed", error };
      queue.current.push({ id, file });
      return { id, name: file.name, url: keep(file), status: "waiting" };
    });
    dispatch({ type: "add", items: added });
    void run();
  };

  const skip = () => {
    instant.current = true;
    setSkipping(true);
    dispatch({ type: "land all" });
  };
  const startOver = () => {
    forget();
    setSkipping(false);
    setOpened(null);
    setLeftOut(0);
    dispatch({ type: "reset" });
  };

  if (items.length === 0)
    return (
      <PhotoPicker room={MAX_PHOTOS} hint={`Up to ${MAX_PHOTOS} photos. JPG, PNG, or WebP, 10 MB each.`} onFiles={add}>
        <BinRow labels={bins} />
      </PhotoPicker>
    );

  const waiting = items.filter((i) => i.status === "waiting" || i.status === "checking");
  const moving = items.filter((i) => i.status === "moving");
  const sorted = items.filter((i) => i.status === "sorted");
  const failed = items.filter((i) => i.status === "failed");
  const done = waiting.length === 0 && moving.length === 0;
  const settled = sorted.length + failed.length;
  const unsure = sorted.filter((i) => i.bin === UNSURE).length;
  const count = (bin: string) => sorted.filter((i) => i.bin === bin).length;
  const shown = opened ? sorted.filter((i) => i.bin === opened) : done ? sorted : [];

  return (
    <div>
      <div className="px-1 sm:px-0">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p role="status" className="font-semibold tabular-nums">
              {done
                ? `Done: ${photos(sorted.length)} sorted${unsure ? `, ${unsure} unsure` : ""}`
                : download !== null
                  ? downloadText(download)
                  : `${sorted.length} of ${items.length - failed.length} sorted`}
            </p>
            <div
              role="progressbar"
              aria-label="Photos handled"
              aria-valuemin={0}
              aria-valuemax={items.length}
              aria-valuenow={settled}
              className="mt-2 h-1.5 w-45 overflow-hidden rounded-full bg-surface-2"
            >
              <div className="h-full rounded-full bg-accent transition-[width] duration-300" style={{ width: `${(settled / items.length) * 100}%` }} />
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {!done && !skipping && !reducedMotion && (
              <button type="button" onClick={skip} className={quietButton}>
                <FastForward className="size-4" aria-hidden /> Skip animation
              </button>
            )}
            {done && (
              <button type="button" onClick={startOver} className={quietButton}>
                <RotateCcw className="size-4" aria-hidden /> Start over
              </button>
            )}
            {items.length < MAX_PHOTOS && (
              <>
                <CameraButton room={MAX_PHOTOS - items.length} onFiles={add}>
                  Camera
                </CameraButton>
                <PhotoButton multiple onFiles={add}>
                  <Plus className="size-4" aria-hidden /> Add photos
                </PhotoButton>
              </>
            )}
          </div>
        </div>

        {leftOut > 0 && (
          <p role="alert" className="mt-4 text-sm text-amber-900 dark:text-amber-200">
            {photos(leftOut)} left out, because a batch holds up to {MAX_PHOTOS}.
          </p>
        )}

        <div className="relative mt-5">
          <AnimatePresence initial={false}>
            {!done && (
              <motion.ul
                aria-label="Photos waiting"
                className="flex h-44 items-start gap-2.5 sm:h-56"
                // The last photo settles before the bins move up.
                exit={{ height: 0, transition: reducedMotion || skipping ? { duration: 0 } : { delay: 0.7, duration: 0.45, ease: "easeInOut" } }}
              >
                {waiting.slice(0, 4).map((item) => (
                  <li key={item.id} className="relative size-16 shrink-0 sm:size-18">
                    {/* eslint-disable-next-line @next/next/no-img-element -- a local photo that must not leave the browser */}
                    <img
                      src={item.url}
                      alt={item.name}
                      className="size-full rounded-[0.9rem] border-2 border-white bg-surface-2 object-cover shadow-[0_6px_18px_rgb(10_20_50/0.16)]"
                    />
                    {item.status === "checking" && (
                      <span className="absolute inset-0 grid place-items-center rounded-[0.9rem] bg-black/35 text-white">
                        <LoaderCircle className="size-5 motion-safe:animate-spin" aria-hidden />
                      </span>
                    )}
                  </li>
                ))}
                {waiting.length > 4 && <li className="pt-6 text-sm text-muted tabular-nums">+{waiting.length - 4}</li>}
              </motion.ul>
            )}
          </AnimatePresence>

          {moving.map((item) => (
            <Flyer
              key={item.id}
              url={item.url}
              target={() => binButtons.current.get(item.bin!)?.querySelector("[data-rim]")}
              onDone={() => dispatch({ type: "landed", id: item.id })}
            />
          ))}

          <ul aria-label="Bins" className="relative z-10 grid grid-cols-[repeat(auto-fit,minmax(4.25rem,1fr))] gap-x-2 gap-y-5">
            {bins.map((label) => (
              <li key={label}>
                <button
                  type="button"
                  ref={(el) => void (el ? binButtons.current.set(label, el) : binButtons.current.delete(label))}
                  disabled={count(label) === 0}
                  aria-expanded={opened === label}
                  aria-label={`${title(label)}, ${photos(count(label))}`}
                  onClick={() => setOpened(opened === label ? null : label)}
                  className="relative block w-full rounded-2xl transition-transform enabled:cursor-pointer enabled:hover:-translate-y-0.5"
                >
                  <Bounce count={count(label)} still={skipping || !!reducedMotion}>
                    <Bin
                      label={label}
                      count={count(label)}
                      active={opened === label}
                      open={moving.some((i) => i.bin === label)}
                      wait={0.4} // just before the photo gets there
                      className="mx-auto max-w-24"
                    />
                  </Bounce>
                  {count(label) > 0 && !skipping && !reducedMotion && (
                    <motion.span
                      key={`plus ${count(label)}`}
                      aria-hidden
                      className="absolute inset-x-0 -top-4 mx-auto w-fit rounded-full bg-accent px-2 py-0.5 text-xs font-semibold text-accent-fg"
                      initial={{ opacity: 0, y: 14 }}
                      animate={{ opacity: [0, 1, 1, 0], y: [14, 0, 0, -6] }}
                      transition={{ delay: 0.1, duration: 0.9, times: [0, 0.2, 0.75, 1] }}
                    >
                      +1
                    </motion.span>
                  )}
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {failed.length > 0 && (
        <div className="mt-6 flex items-start gap-3 rounded-2xl border border-line bg-bg p-5">
          <CircleAlert className="mt-0.5 size-5 shrink-0 text-amber-800 dark:text-amber-300" aria-hidden />
          <div className="min-w-0">
            <p className="font-medium">{photos(failed.length)} couldn&apos;t be sorted</p>
            <ul className="mt-1 space-y-1 text-sm text-muted">
              {failed.map((item) => (
                <li key={item.id} className="break-words">
                  <span className="text-fg">{item.name}</span>: {item.error}
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {shown.length > 0 && (
        <section aria-label="Sorted photos" className="mt-7 border-t border-line px-1 pt-6 sm:px-0">
          <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-xl font-semibold tracking-tight">{opened ? `In the ${opened} bin` : "Where everything went"}</h2>
            <p className="text-sm text-muted">{opened ? "Choose the bin again to see every photo." : "Choose a bin to see only its photos."}</p>
          </div>
          <Contents items={shown} />
        </section>
      )}
    </div>
  );
}
