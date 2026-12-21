"use client";

import { useEffect, useRef, useState } from "react";
import {
  Camera,
  CircleAlert,
  ImageUp,
  LoaderCircle,
  LockKeyhole,
  RefreshCw,
  ScanSearch,
  SlidersHorizontal,
} from "lucide-react";
import { analyze, getFoods, UserError, type FoodTable } from "./api";
import type { Food } from "./estimate";
import evaluation from "./evaluation.json";
import { shrink } from "./shrink";
import { Meal, type Dish } from "./Meal";
import { GuessBars, percent } from "./GuessBars";
import { ScanFrame } from "./Scanner";

type Phase = "start" | "working" | "done" | "error";
type Seen = { guesses: { food: Food; p: number }[]; sure: boolean; ms: number };

const MAX_BYTES = 30 * 1024 * 1024; // before shrinking; phones rarely exceed this
const ACCEPT = "image/jpeg,image/png,image/webp";
// The answer often comes back in a fraction of a second. The scan line still makes one full pass
// (down and back up, see ScanFrame) before the result shows, unless the visitor asked for less motion.
const SCAN_MS = 2800;
const lessMotion = () => typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const examples = ["Pizza", "Ramen", "Sushi", "Caesar salad", "Pad thai", "Hamburger", "Fried rice", "Tiramisu"];

const steps = [
  { Icon: Camera, name: "Add a photo", body: "Take it now or choose a file. One dish per photo." },
  { Icon: ScanSearch, name: "Check the dish", body: "Unsure? Pick the right one from three guesses." },
  { Icon: SlidersHorizontal, name: "Adjust the portion", body: "Change the grams, and the calories and macros update." },
];

const button = "inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 text-sm font-medium transition-colors";

function Row({ name, children }: { name: string; children: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-4 border-t border-line py-2.5 text-sm">
      <dt className="text-muted">{name}</dt>
      <dd className="text-right tabular-nums">{children}</dd>
    </div>
  );
}

/** One sentence on how the model decided, in words. */
function summary({ guesses, sure }: Seen, dishes: number) {
  const [first, second] = guesses;
  const fix = `If it's wrong, pick another guess or tap the dish name to search all ${dishes}.`;
  if (!sure) {
    const others = second ? ` and ${second.food.name.toLowerCase()} at ${percent(second.p)}` : "";
    return `Its best guesses are ${first.food.name.toLowerCase()} at ${percent(first.p)}${others}. Pick the right one, or tap the dish name to search all ${dishes}.`;
  }
  if (!second || percent(second.p) === "<1%") return `No other dish came close. ${fix}`;
  return `${second.food.name} came second at ${percent(second.p)}. ${fix}`;
}

// Everything lives in React state, so a reload clears the photo and the result.
export function Estimator() {
  const [phase, setPhase] = useState<Phase>("start");
  const [waking, setWaking] = useState(false);
  const [error, setError] = useState("");
  const [photo, setPhoto] = useState<string | null>(null);
  const [table, setTable] = useState<FoodTable | null>(null);
  const [dish, setDish] = useState<Dish | null>(null);
  const [seen, setSeen] = useState<Seen | null>(null);
  const [dragging, setDragging] = useState(false);

  const gallery = useRef<HTMLInputElement>(null);
  const camera = useRef<HTMLInputElement>(null);
  const results = useRef<HTMLElement>(null);
  const run = useRef(0); // ignores answers for a photo that was already replaced

  useEffect(() => () => void (photo && URL.revokeObjectURL(photo)), [photo]);

  const start = async (file: File | undefined) => {
    if (!file) return;
    const mine = ++run.current;
    const current = () => mine === run.current;
    setPhoto(null);
    setDish(null);
    setSeen(null);
    setError("");
    setWaking(false);
    setPhase("working");
    const slow = setTimeout(() => current() && setWaking(true), 4000);
    try {
      if (file.size > MAX_BYTES) throw new UserError("That photo is over 30 MB. Try a smaller one.");
      const small = await shrink(file);
      if (!current()) return;
      setPhoto(URL.createObjectURL(small));
      const scanned = wait(lessMotion() ? 0 : SCAN_MS);
      const foods = table ?? (await getFoods());
      if (!current()) return;
      setTable(foods);
      const byId = new Map(foods.foods.map((f) => [f.class_id, f]));
      const began = performance.now();
      const found = await analyze(small);
      const ms = performance.now() - began; // the real answer time, without the scan below
      await scanned;
      if (!current()) return;
      const guesses = found.alternatives.flatMap((a) => {
        const food = byId.get(a.class_id);
        return food ? [{ food, p: a.confidence }] : [];
      });
      const food = byId.get(found.class_id);
      if (!food || !guesses.length) throw new UserError("Something went wrong on the server. Try again.");
      setDish({ food, grams: food.portion_g, unsure: found.uncertain });
      setSeen({ guesses, sure: !found.uncertain, ms });
      setPhase("done");
      requestAnimationFrame(() => results.current?.focus({ preventScroll: true }));
    } catch (e) {
      if (!current()) return;
      setError(e instanceof UserError ? e.message : "Something went wrong. Try again.");
      setPhase("error");
    } finally {
      clearTimeout(slow);
    }
  };

  const onFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    start(e.target.files?.[0]);
    e.target.value = ""; // lets the same photo be chosen again
  };

  const reset = () => {
    run.current++;
    setPhase("start");
    setPhoto(null);
    setDish(null);
    setSeen(null);
  };

  // A guess on the left replaces the dish. Picking the same dish only confirms it, so the grams stay.
  const pickGuess = (id: string) => {
    const food = seen?.guesses.find((g) => g.food.class_id === id)?.food;
    if (!food) return;
    setDish((d) => (d && d.food.class_id === food.class_id ? { ...d, unsure: false } : { food, grams: food.portion_g, unsure: false }));
  };

  const range = table?.range ?? ([0.7, 1.3] as const);
  const top = seen?.guesses[0];
  const tested = top && evaluation.per_class.find((c) => c.class_id === top.food.class_id);

  return (
    <section id="try" aria-label="Try it" className="scroll-mt-24 rounded-[1.75rem] border border-line bg-surface p-3 sm:p-6">
      <input ref={gallery} type="file" accept={ACCEPT} onChange={onFile} className="sr-only" tabIndex={-1} aria-label="Photo file" />
      <input ref={camera} type="file" accept="image/*" capture="environment" onChange={onFile} className="sr-only" tabIndex={-1} aria-label="Camera photo" />

      <ol aria-label="How it works" className="grid gap-x-7 gap-y-5 border-b border-line px-1 pt-1 pb-5 sm:px-0 sm:pt-0 sm:pb-6 md:grid-cols-3">
        {steps.map(({ Icon, name, body }, i) => (
          <li key={name} className="flex gap-3.5">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-surface-2 text-accent">
              <Icon className="size-5" aria-hidden />
            </span>
            <div>
              <p className="text-[15px] font-semibold">
                {i + 1}. {name}
              </p>
              <p className="mt-0.5 text-sm leading-relaxed text-muted">{body}</p>
            </div>
          </li>
        ))}
      </ol>

      {(phase === "start" || phase === "error") && (
        <div className="pt-5 sm:pt-6">
          {phase === "error" && (
            <p role="alert" className="mb-4 flex items-start gap-3 rounded-2xl border border-line bg-bg p-4">
              <CircleAlert className="mt-0.5 size-5 shrink-0 text-amber-800 dark:text-amber-300" aria-hidden />
              {error}
            </p>
          )}
          <div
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
            className={`rounded-[1.25rem] border border-dashed px-6 py-10 text-center transition-colors sm:py-12 ${
              dragging ? "border-accent bg-accent-soft" : "border-accent/50"
            }`}
          >
            <ImageUp className="mx-auto size-8 text-accent" aria-hidden />
            <p className="mt-4 hidden text-lg font-medium sm:block">Drop a photo here</p>
            <p className="mt-4 text-sm text-muted sm:mt-1">One dish per photo works best. JPEG, PNG, or WebP.</p>
            <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
              <button
                type="button"
                onClick={() => camera.current?.click()}
                className={`${button} border border-line hover:bg-surface-2`}
              >
                <Camera className="size-4" aria-hidden /> Take a photo
              </button>
              <button
                type="button"
                onClick={() => gallery.current?.click()}
                className={`${button} bg-accent text-accent-fg hover:bg-accent-strong`}
              >
                <ImageUp className="size-4" aria-hidden /> Choose a photo
              </button>
            </div>
          </div>
          <ul aria-label="Some of the dishes it knows" className="mt-6 flex flex-wrap justify-center gap-2">
            {examples.map((name) => (
              <li key={name} className="rounded-full bg-surface-2 px-3.5 py-1.5 text-[13px]">
                {name}
              </li>
            ))}
            <li className="px-2 py-1.5 text-[13px] text-muted">and {evaluation.dishes - examples.length} more</li>
          </ul>
          <p className="mt-5 mb-1 flex items-center justify-center gap-2 text-center text-sm text-muted">
            <LockKeyhole className="size-4 shrink-0" aria-hidden /> Your photo is processed in memory and never saved.
          </p>
        </div>
      )}

      {phase === "working" && (
        <div role="status" className="flex flex-col items-center gap-5 pt-7 pb-3 text-center">
          <ScanFrame scanning className="aspect-square w-full max-w-72 bg-surface-2">
            {photo && (
              // A local object URL: next/image can't optimize it and it must not leave the browser.
              // eslint-disable-next-line @next/next/no-img-element
              <img src={photo} alt="Your photo, being scanned" className="size-full object-cover" />
            )}
          </ScanFrame>
          <div className="flex items-start gap-3 text-left">
            <LoaderCircle className="mt-0.5 size-5 shrink-0 text-accent motion-safe:animate-spin" aria-hidden />
            <div>
              <p className="font-medium">{waking ? "Waking the server…" : "Recognizing the dish…"}</p>
              <p className="mt-1 text-sm text-muted">
                {waking ? "It sleeps when nobody uses it, so the first photo takes longer." : "This usually takes a few seconds."}
              </p>
            </div>
          </div>
        </div>
      )}

      {phase === "done" && table && seen && top && (
        <section ref={results} tabIndex={-1} aria-label="Result" className="px-1 pt-7 outline-none sm:px-2">
          <div className="mb-7 flex flex-wrap items-center justify-between gap-5">
            <div className="min-w-0 flex-[1_1_20rem]">
              <p className="text-sm text-muted">The model says</p>
              <h2 className="mt-1 text-3xl font-semibold leading-tight tracking-tight">
                {seen.sure ? `${top.food.name}, ${percent(top.p)} sure` : "Not sure"}
              </h2>
              <p className="mt-2.5 max-w-[60ch] leading-relaxed text-muted">{summary(seen, table.foods.length)}</p>
            </div>
            <button type="button" onClick={reset} className={`${button} border border-line hover:bg-surface-2`}>
              <RefreshCw className="size-4" aria-hidden /> New photo
            </button>
          </div>

          <div className="grid gap-9 border-t border-line pt-7 md:grid-cols-2 lg:grid-cols-[1fr_1.35fr_1fr]">
            <section aria-labelledby="guesses">
              <h3 id="guesses" className="mb-4 font-semibold">
                Top three guesses
              </h3>
              <GuessBars
                grow
                guesses={seen.guesses.map((g) => ({ id: g.food.class_id, name: g.food.name, p: g.p }))}
                picked={dish?.food.class_id}
                onPick={pickGuess}
              />
              <p className="mt-3.5 text-[13px] leading-normal text-muted">
                Pick a guess to use it for your meal. Below {Math.round(evaluation.threshold * 100)}%, the dish is marked unsure.
              </p>
            </section>

            <section aria-labelledby="meal" className="min-w-0">
              <h3 id="meal" className="mb-4 font-semibold">
                Your meal
              </h3>
              {dish && <Meal dish={dish} foods={table.foods} range={range} onChange={(change) => setDish((d) => d && { ...d, ...change })} />}
            </section>

            <section aria-labelledby="about-photo" className="md:col-span-2 lg:col-span-1">
              <h3 id="about-photo" className="mb-4 font-semibold">
                About this photo
              </h3>
              <div className="mb-4 flex items-center gap-4">
                <ScanFrame scanning={false} small className="size-24 shrink-0 rounded-2xl bg-surface-2">
                  {photo && (
                    // eslint-disable-next-line @next/next/no-img-element -- a local photo that must not leave the browser
                    <img src={photo} alt="Your photo" className="size-full object-cover" />
                  )}
                </ScanFrame>
                <p className="text-sm leading-normal text-muted">
                  The model looks at the middle square of the photo. If the dish is cut off, try a closer photo.
                </p>
              </div>
              <dl>
                {tested && (
                  <>
                    <Row name={`${top.food.name}, test photos named right`}>{Math.round(tested.recall * 100)}%</Row>
                    <Row name="Mixed up most with">
                      {tested.confused_with ? `${tested.confused_with}, ${tested.confused_photos} of ${tested.photos}` : "Nothing"}
                    </Row>
                  </>
                )}
                <Row name="Needed to be sure">{Math.round(evaluation.threshold * 100)}% or more</Row>
                <Row name="Time to answer">{(seen.ms / 1000).toFixed(1)} s</Row>
                <Row name="Model">{evaluation.model}</Row>
                <Row name="Runs on">The server, in memory</Row>
              </dl>
              {tested && (
                <p className="mt-3 text-[13px] leading-normal text-muted">
                  The first two rows were measured on {tested.photos} {top.food.name.toLowerCase()} photos the model never saw, so they describe the model,
                  not your photo.
                </p>
              )}
            </section>
          </div>
        </section>
      )}
    </section>
  );
}
