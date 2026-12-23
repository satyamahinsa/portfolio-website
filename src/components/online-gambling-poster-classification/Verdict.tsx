"use client";

import { motion } from "motion/react";
import { useLessMotion } from "@/components/food-calorie-estimator/useLessMotion";
import { isGambling, sureness } from "./answer";

const looks = {
  gambling: { panel: "bg-red-50 dark:bg-red-400/10", title: "text-red-800 dark:text-red-300" },
  safe: { panel: "bg-emerald-50 dark:bg-emerald-400/10", title: "text-emerald-900 dark:text-emerald-300" },
};

/** The answer in words, and on a scale from "not gambling" to "gambling". `p` is null when no text was found. */
export function Verdict({ p, note = "", delay = 0 }: { p: number | null; note?: string; delay?: number }) {
  const lessMotion = useLessMotion();
  const wait = lessMotion ? 0 : delay;
  if (p === null)
    return (
      <div className="rounded-[1.25rem] bg-surface-2 p-5">
        <h3 className="text-2xl font-bold tracking-tight">No text to judge</h3>
        <p className="mt-2 leading-relaxed text-muted">The answer depends on words only, so without any there is nothing to go on. Try a sharper or larger image.</p>
      </div>
    );
  const look = looks[isGambling(p) ? "gambling" : "safe"];
  const doubt = p > 0.3 && p < 0.7 ? "That is close to a coin flip, so don't rely on it." : "";
  return (
    <motion.div
      className={`rounded-[1.25rem] p-5 ${look.panel}`}
      initial={lessMotion ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: wait, duration: 0.35 }}
    >
      <h3 className={`text-2xl font-bold tracking-tight ${look.title}`}>{isGambling(p) ? "Gambling ad" : "Not a gambling ad"}</h3>
      <p className="mt-2 text-[15px] leading-relaxed">{[`The model is ${sureness(p)} sure.`, doubt, note].filter(Boolean).join(" ")}</p>
      <div aria-hidden>
        <div className="relative mx-3 mt-5 h-3">
          <div className="absolute inset-y-0 -inset-x-3 rounded-full bg-linear-to-r from-emerald-700 via-line to-red-700 dark:from-emerald-400 dark:to-red-400" />
          <motion.span
            className="absolute top-1/2 -mt-3 -ml-3 size-6 rounded-full border-4 border-surface bg-fg shadow"
            initial={lessMotion ? false : { left: "50%" }}
            animate={{ left: `${p * 100}%` }}
            transition={{ delay: wait + 0.15, type: "spring", stiffness: 90, damping: 13 }}
          />
        </div>
        <div className="mt-2.5 flex justify-between text-xs text-muted">
          <span>Not gambling</span>
          <span>Gambling</span>
        </div>
      </div>
    </motion.div>
  );
}
