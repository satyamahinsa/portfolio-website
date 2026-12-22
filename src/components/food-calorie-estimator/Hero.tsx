"use client";

import { motion } from "motion/react";
import { Reveal, SplitText } from "@/components/motion";
import { projects } from "@/content/profile";
import { GuessBars, percent } from "./GuessBars";
import { evaluation as e, results } from "./results";
import { PizzaDrawing, ScanFrame } from "./Scanner";
import { useLessMotion } from "./useLessMotion";

const project = projects.find((p) => p.slug === "food-calorie-estimator")!;

const facts = [
  { value: results.accuracy, label: `of ${results.photos} test photos named right` },
  { value: results.topThree, label: "with the right dish in the top three guesses" },
  { value: String(e.dishes), label: "dishes, from apple pie to waffles" },
];
const SCAN = 0.5; // seconds before the line starts
const BARS = SCAN + 2.2; // after one sweep

/** The scan, then the guesses: what the model really answered for a sample pizza photo, over a drawing of one. */
function Picture() {
  const lessMotion = useLessMotion();
  const guesses = e.example.map((g) => ({ id: g.name, name: g.name, p: g.p }));
  const best = e.example[0];
  return (
    // The key starts it over without the animation once the browser says the visitor wants less motion.
    <div key={String(lessMotion)} aria-hidden className="flex flex-[1_1_18rem] flex-col items-center gap-5 xl:flex-row xl:justify-center xl:gap-7">
      <ScanFrame scanning sweeps={1} delay={SCAN} className="w-44 shrink-0 sm:w-52">
        <PizzaDrawing className="w-full" />
      </ScanFrame>
      <div className="w-full max-w-64 min-w-0 xl:w-64">
        <motion.div
          initial={lessMotion ? false : { opacity: 0, y: 6 }}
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
    <div className="mt-8 flex flex-wrap items-center gap-x-14 gap-y-8">
      <div className="min-w-0 flex-[1_1_30rem]">
        {/* The same label as on the other project pages. */}
        <Reveal>
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs text-muted">
            <span className="rounded-full bg-accent-soft px-2.5 py-1 text-accent">{project.group}</span>
            <span>{project.category}</span>
            <span aria-hidden>·</span>
            <span>{project.year}</span>
          </p>
        </Reveal>
        <h1 className="mt-5 text-[clamp(2.25rem,6vw,4rem)] font-semibold leading-[1.05] tracking-[-0.035em]">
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
          <p className="mt-7 border-t border-line pt-5 text-sm font-semibold">What this project achieved</p>
          <dl className="mt-3 grid max-w-xl grid-cols-3 gap-4 sm:gap-6">
            {facts.map((f) => (
              <div key={f.label} className="flex flex-col-reverse justify-end gap-1.5">
                <dt className="text-[13px] leading-snug text-muted sm:text-sm">{f.label}</dt>
                <dd className="text-[clamp(1.5rem,7vw,2.75rem)] font-bold leading-none tracking-tight text-accent tabular-nums">{f.value}</dd>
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
