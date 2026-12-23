"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import { motion } from "motion/react";
import { useLessMotion } from "@/components/food-calorie-estimator/useLessMotion";
import type { Word } from "./reader/clean";
import type { Point } from "./reader/pixels";

// Long posters scroll inside the list, so the tool keeps its size.
const list = "flex h-full flex-wrap content-start gap-1.5 overflow-y-auto pr-2 [scrollbar-width:thin]";
const chip = "inline-flex max-w-full items-center rounded-lg px-2 py-0.5 font-mono text-[13px] leading-relaxed break-all";

function FlyingWord({ text, from }: { text: string; from: () => DOMRect | undefined }) {
  const ref = useRef<HTMLLIElement>(null);
  const lessMotion = useLessMotion();
  const start = useRef(from);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.parentElement!.scrollTop = el.parentElement!.scrollHeight; // follows the reading
    const source = start.current();
    if (!source || lessMotion || !el.animate) return;
    const here = el.getBoundingClientRect();
    // A copy above the page makes the flight, because the scrolling list would cut it off.
    const copy = el.cloneNode(true) as HTMLElement;
    copy.setAttribute("aria-hidden", "true");
    Object.assign(copy.style, { position: "fixed", left: `${here.x}px`, top: `${here.y}px`, zIndex: "40", listStyle: "none", pointerEvents: "none" });
    document.body.append(copy);
    const move = `translate(${source.x + source.width / 2 - here.x - here.width / 2}px, ${source.y + source.height / 2 - here.y - here.height / 2}px)`;
    const flight = copy.animate([{ transform: move, opacity: 0.2 }, { transform: "none", opacity: 1 }], { duration: 520, easing: "cubic-bezier(0.2, 0.9, 0.3, 1)" });
    const wait = el.animate([{ opacity: 0 }, { opacity: 0 }], { duration: 520 });
    flight.onfinish = () => copy.remove();
    return () => {
      wait.cancel();
      copy.remove();
    };
  }, [lessMotion]);
  return (
    <li ref={ref} className={`${chip} bg-surface-2`}>
      {text}
    </li>
  );
}

/** The words as they were read. Each one flies in from its place on the poster. `done` brings the first words back into view. */
export function ReadWords({ texts, boxes, poster, done }: { done: boolean; texts: string[]; boxes: Point[][]; poster: React.RefObject<HTMLElement | null> }) {
  const ref = useRef<HTMLUListElement>(null);
  useEffect(() => {
    if (done) ref.current!.scrollTop = 0;
  }, [done]);
  const from = (box: number) => () => {
    const area = poster.current?.getBoundingClientRect();
    if (!area || !boxes[box]) return undefined;
    const [xs, ys] = [boxes[box].map((p) => p[0]), boxes[box].map((p) => p[1])];
    const [l, t] = [Math.min(...xs), Math.min(...ys)];
    return new DOMRect(area.x + l * area.width, area.y + t * area.height, (Math.max(...xs) - l) * area.width, (Math.max(...ys) - t) * area.height);
  };
  return (
    <ul ref={ref} tabIndex={0} aria-label="Words as they were read" className={list}>
      {texts.flatMap((text, box) =>
        text
          .split(" ")
          .filter(Boolean)
          .map((word, i) => <FlyingWord key={`${box}-${i}`} text={word} from={from(box)} />),
      )}
    </ul>
  );
}

const looks = {
  kept: "bg-surface-2",
  corrected: "bg-accent-soft font-medium text-accent",
  removed: "text-muted line-through ring-1 ring-line ring-inset",
};

/** The words after cleaning: corrected ones are marked, and removed ones are crossed out. */
export function CleanWords({ words, step = 0 }: { words: Word[]; step?: number }) {
  const lessMotion = useLessMotion();
  return (
    <ul tabIndex={0} aria-label="Words after cleaning" className={list}>
      {words.map(({ text, change }, i) => (
        <motion.li
          key={i}
          className={`${chip} ${looks[change ?? "kept"]}`}
          initial={lessMotion ? false : { opacity: 0, rotateX: 90 }}
          animate={{ opacity: 1, rotateX: 0 }}
          transition={{ delay: lessMotion ? 0 : i * step, duration: 0.26 }}
        >
          {change === "corrected" && <span aria-hidden>✓&nbsp;</span>}
          {text}
          {change && <span className="sr-only"> ({change})</span>}
        </motion.li>
      ))}
    </ul>
  );
}
