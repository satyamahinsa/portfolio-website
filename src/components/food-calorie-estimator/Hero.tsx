"use client";

import { motion, useReducedMotion } from "motion/react";
import { Reveal, SplitText } from "@/components/motion";
import evaluation from "./evaluation.json";
import { GuessBars, percent } from "./GuessBars";
import { PizzaDrawing, ScanFrame } from "./Scanner";

// evaluation.json is written by `python -m src.run 05` in the estimator repo, the example guesses included.
const e = evaluation;
const facts = [
  { value: `${Math.round(e.top1 * 100)}%`, label: `of ${e.photos.toLocaleString("en-US")} test photos named right` },
  { value: String(e.dishes), label: "dishes, from apple pie to waffles" },
  { value: "0", label: "photos stored" },
];
const SCAN = 0.5; // seconds before the line starts
const BARS = SCAN + 2.2; // after one sweep

/** The scan, then the guesses: what the model really answered for a sample pizza photo, over a drawing of one. */
function Picture() {
  const reducedMotion = useReducedMotion();
  const guesses = e.example.map((g) => ({ id: g.name, name: g.name, p: g.p }));
  const best = e.example[0];
  return (
    <div aria-hidden className="flex flex-[1_1_18rem] flex-col items-center gap-5 xl:flex-row xl:justify-center xl:gap-7">
      <ScanFrame scanning sweeps={1} delay={SCAN} className="w-44 shrink-0 sm:w-52">
        <PizzaDrawing className="w-full" />
      </ScanFrame>
      <div className="w-full max-w-64 min-w-0 xl:w-64">
        <motion.div
          initial={reducedMotion ? false : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: BARS + 0.3, duration: 0.4 }}
        >
          <p className="text-[13px] text-muted">The model says</p>
          <p className="text-2xl font-semibold tracking-tight">
            {best.name}, {percent(best.p)} sure
          </p>
        </motion.div>
        <div className="mt-3">
          <GuessBars guesses={guesses} grow delay={BARS} />
        </div>
      </div>
    </div>
  );
}

/** The short story: what it does, how well, and where to start. */
export function Hero() {
  return (
    <div className="mt-8 flex flex-wrap items-center gap-x-14 gap-y-10">
      <div className="min-w-0 flex-[1_1_30rem]">
        <h1 className="text-[clamp(2.25rem,6vw,4rem)] font-semibold leading-[1.05] tracking-[-0.035em]">
          <SplitText text="What's on your plate?" />
          <br />
          <span className="font-serif font-normal italic text-accent">
            <SplitText text={`${e.dishes} dishes, estimated`} delay={0.15} />
          </span>
        </h1>
        <Reveal delay={0.2}>
          <p className="mt-5 max-w-lg text-lg leading-relaxed text-muted">
            This tool names the dish in a photo and estimates its calories. Change the dish or the portion, and the numbers update.
          </p>
          <dl className="mt-7 grid max-w-xl grid-cols-3 gap-4 border-t border-line pt-5 sm:gap-6">
            {facts.map((f) => (
              <div key={f.label} className="flex flex-col-reverse justify-end gap-0.5">
                <dt className="text-[13px] leading-snug text-muted sm:text-sm">{f.label}</dt>
                <dd className="text-2xl font-semibold tracking-tight tabular-nums">{f.value}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3">
            <a
              href="#try"
              className="inline-flex min-h-12 items-center rounded-full bg-accent px-6 text-[15px] font-medium text-accent-fg transition-transform hover:scale-[1.03]"
            >
              Estimate a meal
            </a>
            <a href="#method" className="inline-flex min-h-11 items-center text-[15px] text-accent underline underline-offset-4">
              See the full evaluation
            </a>
          </div>
        </Reveal>
      </div>
      <Picture />
    </div>
  );
}
