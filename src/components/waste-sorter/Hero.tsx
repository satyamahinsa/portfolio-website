"use client";

import { motion, useReducedMotion } from "motion/react";
import { Milk } from "lucide-react";
import { Reveal, SplitText } from "@/components/motion";
import { Bin } from "./bins";
import { evaluation, metadata } from "./classifier/model";
import { percent } from "./classifier/prediction";

const facts = [
  { value: percent(evaluation.correct / evaluation.photos), label: `of ${evaluation.photos.toLocaleString("en")} test photos in the right bin` },
  { value: `${metadata.labels.length}`, label: `categories, from ${metadata.labels[0]} to ${metadata.labels.at(-1)}` },
  { value: "0", label: "photos sent anywhere" },
];

/** Three bins, with a photo dropping into the open one. */
function Picture() {
  const reducedMotion = useReducedMotion();
  return (
    <div aria-hidden className="flex flex-[1_1_18rem] items-end justify-center gap-3 pt-16">
      <div className="w-[26%] max-w-32 [&>span:last-child]:hidden">
        <Bin label="glass" />
      </div>
      <div className="relative isolate w-[34%] max-w-42 [&>span:last-child]:hidden">
        <motion.span
          className="absolute left-1/2 -top-[3%] -z-10 -ml-[19%] grid aspect-square w-[38%] place-items-center rounded-[14%] border-4 border-white bg-[#f3e3b5] text-[#7a5a00] shadow-[0_6px_18px_rgb(10_20_50/0.2)]"
          // The same starting pose on the server and in the browser, so hydration matches. useReducedMotion() is
          // null on the server, so reduced motion may only change the transition: there the photo appears at once.
          initial={{ y: "-170%", rotate: -24, opacity: 0 }}
          animate={{ y: 0, rotate: 6, opacity: 1 }}
          transition={reducedMotion ? { duration: 0 } : { delay: 0.5, type: "spring", stiffness: 130, damping: 13 }}
        >
          <Milk className="size-1/2" />
        </motion.span>
        <Bin label="plastic" open />
      </div>
      <div className="w-[26%] max-w-32 [&>span:last-child]:hidden">
        <Bin label="paper" />
      </div>
    </div>
  );
}

/** The short story: what it does, how well, and where to start. */
export function Hero() {
  return (
    <div className="mt-8 flex flex-wrap items-center gap-x-14 gap-y-8">
      <div className="min-w-0 flex-[1_1_30rem]">
        <h1 className="text-[clamp(2.25rem,6vw,4rem)] font-semibold leading-[1.05] tracking-[-0.035em]">
          <SplitText text="Which bin is it?" />
          <br />
          <span className="font-serif font-normal italic text-accent">
            <SplitText text="Ten kinds of waste, sorted" delay={0.15} />
          </span>
        </h1>
        <Reveal delay={0.2}>
          <p className="mt-5 max-w-lg text-lg leading-relaxed text-muted">
            This tool looks at a photo of waste and picks one of ten categories. Let it sort a whole batch, or guess the bin yourself and throw.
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
              href="#play"
              className="inline-flex min-h-12 items-center rounded-full bg-accent px-6 text-[15px] font-medium text-accent-fg transition-transform hover:scale-[1.03]"
            >
              Start sorting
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
