"use client";

import { motion } from "motion/react";
import { useLessMotion } from "./useLessMotion";

/** "<1%" for tiny shares, whole percents otherwise. */
export const percent = (p: number) => (p < 0.01 ? "<1%" : `${Math.round(p * 100)}%`);

export type Guess = { id: string; name: string; p: number };

/**
 * The model's top guesses as bars. With `onPick` each row is a button that puts that dish on the plate.
 * `grow` animates the bars in after `delay` seconds.
 */
export function GuessBars({
  guesses,
  picked,
  onPick,
  grow = false,
  delay = 0,
}: {
  guesses: Guess[];
  picked?: string;
  onPick?: (id: string) => void;
  grow?: boolean;
  delay?: number;
}) {
  const lessMotion = useLessMotion();
  return (
    <ul className="space-y-1.5">
      {guesses.map((g, i) => {
        const chosen = picked ? g.id === picked : i === 0;
        const row = (
          <>
            <span className="truncate text-left">{g.name}</span>
            <span aria-hidden className="h-2 overflow-hidden rounded-full bg-surface-2">
              <motion.span
                className={`block h-full origin-left rounded-full ${chosen ? "bg-accent" : "bg-[#8b98b8] dark:bg-[#55617f]"}`}
                style={{ width: `${Math.max(g.p * 100, 2)}%` }}
                initial={grow && !lessMotion ? { scaleX: 0 } : false}
                animate={{ scaleX: 1 }}
                transition={{ delay: delay + i * 0.12, duration: 0.7, ease: [0.2, 0.8, 0.2, 1] }}
              />
            </span>
            <span className="text-right tabular-nums">{percent(g.p)}</span>
          </>
        );
        const grid = `grid w-full grid-cols-[minmax(0,6.5rem)_1fr_2.75rem] items-center gap-3 text-sm ${chosen ? "font-semibold" : ""}`;
        return (
          <li key={g.id}>
            {onPick ? (
              <button
                type="button"
                aria-pressed={chosen}
                aria-label={`${g.name}, ${percent(g.p)}`}
                onClick={() => onPick(g.id)}
                className={`${grid} min-h-11 rounded-xl border px-2.5 transition-colors ${
                  chosen ? "border-accent bg-accent-soft" : "border-transparent hover:border-line hover:bg-surface-2"
                }`}
              >
                {row}
              </button>
            ) : (
              <div className={`${grid} min-h-8`}>{row}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
