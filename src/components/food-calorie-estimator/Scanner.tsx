"use client";

import { motion } from "motion/react";
import { useLessMotion } from "./useLessMotion";

// Written out in full so Tailwind sees every class.
const marks = {
  large: [
    "top-2.5 left-2.5 size-5 rounded-tl-md border-t-[3px] border-l-[3px] sm:size-6",
    "top-2.5 right-2.5 size-5 rounded-tr-md border-t-[3px] border-r-[3px] sm:size-6",
    "bottom-2.5 left-2.5 size-5 rounded-bl-md border-b-[3px] border-l-[3px] sm:size-6",
    "right-2.5 bottom-2.5 size-5 rounded-br-md border-r-[3px] border-b-[3px] sm:size-6",
  ],
  small: [
    "top-1.5 left-1.5 size-3.5 rounded-tl border-t-2 border-l-2",
    "top-1.5 right-1.5 size-3.5 rounded-tr border-t-2 border-r-2",
    "bottom-1.5 left-1.5 size-3.5 rounded-bl border-b-2 border-l-2",
    "right-1.5 bottom-1.5 size-3.5 rounded-br border-r-2 border-b-2",
  ],
};

/**
 * A square frame with corner marks. While `scanning`, a line sweeps up and down over what is inside.
 * `sweeps` limits how many times it passes; without it, it keeps going until scanning stops.
 */
export function ScanFrame({
  children,
  scanning,
  sweeps,
  delay = 0,
  small = false,
  className = "",
}: {
  children: React.ReactNode;
  scanning: boolean;
  sweeps?: number;
  delay?: number;
  small?: boolean;
  className?: string;
}) {
  const lessMotion = useLessMotion();
  return (
    <div className={`relative overflow-hidden rounded-3xl border border-line bg-surface shadow-[0_10px_30px_rgb(10_20_50/0.08)] ${className}`}>
      {children}
      {marks[small ? "small" : "large"].map((place) => (
        <span key={place} aria-hidden className={`pointer-events-none absolute border-accent ${place}`} />
      ))}
      {scanning && !lessMotion && (
        <motion.span
          aria-hidden
          data-testid="scan-line"
          className="pointer-events-none absolute inset-x-0 h-[3px] bg-accent shadow-[0_0_18px_6px_var(--glow-strong)]"
          initial={{ top: "0%", opacity: 0 }}
          animate={sweeps ? { top: ["0%", "100%", "0%"], opacity: [1, 1, 0] } : { top: ["0%", "100%"], opacity: 1 }}
          transition={
            sweeps
              ? { delay, duration: 2.2, ease: "easeInOut", repeat: sweeps - 1 }
              : { delay, duration: 1.4, ease: "easeInOut", repeat: Infinity, repeatType: "reverse" }
          }
        />
      )}
    </div>
  );
}

/** A drawn pizza for the hero. Food-101 photos are fair use only, so none of them appear on the page. */
export function PizzaDrawing({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 200" aria-hidden className={`block ${className}`}>
      <circle cx="100" cy="100" r="74" className="fill-accent-soft" />
      <circle cx="100" cy="100" r="60" fill="#d9a441" />
      <circle cx="100" cy="100" r="52" fill="#f3e3b5" />
      <path d="M100 48v104M48 100h104M63 63l74 74M137 63l-74 74" stroke="#d9a441" strokeWidth="2" />
      {[
        [82, 82, 8],
        [118, 90, 8],
        [96, 120, 8],
        [124, 122, 6],
      ].map(([cx, cy, r]) => (
        <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={r} fill="#c0503a" />
      ))}
    </svg>
  );
}
