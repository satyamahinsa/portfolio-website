"use client";

import { motion } from "motion/react";
import { useLessMotion } from "@/components/food-calorie-estimator/useLessMotion";
import type { Point } from "./reader/pixels";

const stamps = {
  gambling: { text: "GAMBLING AD", color: "text-red-700" },
  safe: { text: "NOT GAMBLING", color: "text-emerald-800" },
};

/** The answer, slammed onto the poster like a rubber stamp. */
function Stamp({ kind, delay }: { kind: keyof typeof stamps; delay: number }) {
  const lessMotion = useLessMotion();
  const { text, color } = stamps[kind];
  return (
    <motion.span
      aria-hidden
      data-testid="stamp"
      className={`absolute top-[45%] left-1/2 rounded-[0.3em] border-[0.16em] border-current bg-white/95 px-[0.55em] py-[0.32em] text-[clamp(1.25rem,9cqw,2.25rem)] leading-none font-extrabold tracking-wide whitespace-nowrap shadow-[0_8px_30px_rgb(0_0_0/0.25)] ${color}`}
      style={{ x: "-50%", y: "-50%", rotate: -13 }}
      initial={lessMotion ? false : { opacity: 0, scale: 2.7 }}
      animate={{ opacity: 1, scale: [null, 0.92, 1] }}
      transition={{ delay: lessMotion ? 0 : delay, duration: 0.42, times: [0, 0.6, 1], ease: "easeOut" }}
    >
      {text}
    </motion.span>
  );
}

/**
 * A poster with what the reader does to it: a scan line while it looks for text, a box around every line it found,
 * and a stamp with the answer. `answer` is true for a gambling ad.
 */
export function Poster({
  children,
  scanning = false,
  sweeps,
  scanDelay = 0,
  boxes = [],
  boxDelay = 0,
  answer,
  stampDelay = 0,
  className = "",
  ref,
}: {
  children: React.ReactNode;
  scanning?: boolean;
  sweeps?: number;
  scanDelay?: number;
  boxes?: Point[][];
  boxDelay?: number;
  answer?: boolean;
  stampDelay?: number;
  className?: string;
  ref?: React.Ref<HTMLDivElement>;
}) {
  const lessMotion = useLessMotion();
  return (
    <motion.div
      ref={ref}
      className={`relative overflow-hidden rounded-[1.35rem] border border-line bg-surface shadow-[0_14px_40px_rgb(10_20_50/0.14)] ${className}`}
      animate={answer === undefined || lessMotion ? { x: 0, y: 0 } : { x: [0, 3, -3, 2, 0], y: [0, -3, 2, 1, 0] }}
      transition={{ delay: stampDelay + 0.18, duration: 0.3 }}
    >
      {children}
      <svg aria-hidden viewBox="0 0 1 1" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 size-full">
        {boxes.map((corners, i) => (
          <motion.polygon
            key={i}
            points={corners.map((p) => p.join()).join(" ")}
            fill="rgb(20 240 40 / 0.12)"
            stroke="#14f028"
            strokeWidth={2.5}
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
            initial={lessMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            // From top to bottom, like the scan line.
            transition={{ delay: lessMotion ? 0 : boxDelay * corners[2][1], duration: 0.2 }}
          />
        ))}
      </svg>
      {scanning && !lessMotion && (
        <motion.span
          aria-hidden
          data-testid="scan-line"
          className="pointer-events-none absolute inset-x-0 h-[3px] bg-[#14f028] shadow-[0_0_20px_7px_rgb(20_240_40/0.45)]"
          initial={{ top: "0%", opacity: 0 }}
          animate={sweeps ? { top: ["0%", "100%"], opacity: [1, 1, 0] } : { top: ["0%", "100%"], opacity: 1 }}
          transition={
            sweeps
              ? { delay: scanDelay, duration: 1.4, ease: "linear", opacity: { delay: scanDelay, duration: 1.4, times: [0, 0.95, 1] } }
              : { duration: 1.4, ease: "easeInOut", repeat: Infinity, repeatType: "reverse" }
          }
        />
      )}
      {answer !== undefined && (
        // The stamp is sized by the width of the poster.
        <div className="@container pointer-events-none absolute inset-0">
          <Stamp kind={answer ? "gambling" : "safe"} delay={stampDelay} />
        </div>
      )}
    </motion.div>
  );
}
