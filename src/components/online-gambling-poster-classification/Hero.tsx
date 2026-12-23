"use client";

import Image from "next/image";
import { Reveal, SplitText } from "@/components/motion";
import { projects } from "@/content/profile";
import { useLessMotion } from "@/components/food-calorie-estimator/useLessMotion";
import { isGambling } from "./answer";
import heroPoster from "./heroPoster.json";
import { Poster } from "./Poster";
import type { Point } from "./reader/pixels";
import { results } from "./results";

const project = projects.find((p) => p.slug === "online-gambling-poster-classification")!;
const facts = [
  { value: results.accuracy, label: `of ${results.posters} test posters classified right` },
  { value: results.caught, label: "of the gambling posters caught" },
  { value: "5,000", label: "posters collected, half of them gambling ads" },
];
const SCAN = 0.7; // seconds before the line starts

// heroPoster.json is written by tests/online-gambling-poster-classification/hero.mjs: the page's own reader looked at the poster.
const boxes = heroPoster.boxes as Point[][];

/** The page's own reading of a drawn poster: it is scanned, its lines are boxed, and it gets its stamp. */
function Picture() {
  const lessMotion = useLessMotion();
  return (
    // The key starts it over without the animation once the browser says the visitor wants less motion.
    <div key={String(lessMotion)} aria-hidden className="flex flex-[1_1_18rem] justify-center">
      <Poster
        className="w-64 rotate-[2.5deg] sm:w-76"
        scanning
        sweeps={1}
        scanDelay={SCAN}
        boxes={boxes}
        boxDelay={SCAN + 1.4}
        answer={isGambling(heroPoster.p)}
        stampDelay={SCAN + 2}
      >
        <Image src="/projects/online-gambling-poster-classification/hero.webp" alt="" width={800} height={1000} sizes="20rem" priority className="block w-full" />
      </Poster>
    </div>
  );
}

/** The short story: what it does, how well, and where to start. */
export function Hero() {
  return (
    <div className="mt-8 flex flex-wrap items-center gap-x-14 gap-y-10">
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
          <SplitText text="Is this poster a gambling ad?" />
          <br />
          <span className="font-serif font-normal italic text-accent">
            <SplitText text="The words give it away" delay={0.15} />
          </span>
        </h1>
        <Reveal delay={0.2}>
          <p className="mt-5 max-w-lg text-lg leading-relaxed text-muted">
            This tool reads the text on a poster, cleans up what it misread, and decides whether it promotes online gambling.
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
              Check a poster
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
