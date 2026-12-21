"use client";

import { useEffect, useEffectEvent, useRef } from "react";
import { animate } from "motion/react";

const SIZE = 84;
const RISE = -60; // how far the curve rises before it falls
const GAP = 8; // space between the photo and the rim before it drops

type Props = {
  url: string;
  target: () => Element | null | undefined;
  onDone: () => void;
};

/**
 * One photo on its way to a bin. It curves to just above the rim, then drops behind the front of the bin.
 * `onDone` is called once it is completely inside. The bin is measured on every frame, so resizing the window is fine.
 */
export function Flyer({ url, target, onDone }: Props) {
  const tile = useRef<HTMLDivElement>(null);
  const done = useEffectEvent(onDone);
  /** `fly` goes from 0 to 1 on the way to the bin, then `drop` does the same on the way in. */
  const place = useEffectEvent((fly: number, drop: number) => {
    const el = tile.current;
    const area = el?.offsetParent?.getBoundingClientRect();
    const bin = target()?.getBoundingClientRect();
    if (!el || !area || !bin) return;
    const small = Math.min(0.5, (bin.width * 0.45) / SIZE); // has to fit through the opening
    const scale = fly < 0.4 ? 1 : 1 - ((fly - 0.4) / 0.6) * (1 - small);
    const half = (SIZE * small) / 2;
    const x = bin.left + bin.width / 2 - area.left - SIZE / 2;
    const above = bin.top - area.top - half - GAP - SIZE / 2;
    const inside = 2 * half + GAP + bin.width * 0.2; // well past the rim, so it is out of sight before the count changes
    const y = 2 * (1 - fly) * fly * RISE + above * fly * fly + inside * drop;
    el.style.transform = `translate(${x * fly}px, ${y}px) rotate(${(fly - drop) * 12}deg) scale(${scale})`;
    el.style.zIndex = drop > 0 ? "5" : "20"; // the bins are at 10
  });

  useEffect(() => {
    let step = animate(0, 1, {
      duration: 0.9,
      ease: [0.45, 0, 0.4, 1],
      onUpdate: (p) => place(p, 0),
      onComplete: () => {
        step = animate(0, 1, { duration: 0.28, ease: [0.5, 0, 0.9, 0.6], onUpdate: (p) => place(1, p), onComplete: () => done() });
      },
    });
    return () => step.stop();
  }, []);

  return (
    <div ref={tile} aria-hidden data-flyer className="pointer-events-none absolute left-0 top-0 z-20" style={{ width: SIZE, height: SIZE }}>
      {/* eslint-disable-next-line @next/next/no-img-element -- a local photo that must not leave the browser */}
      <img src={url} alt="" className="size-full rounded-2xl border-2 border-white object-cover shadow-[0_6px_18px_rgb(10_20_50/0.2)]" />
    </div>
  );
}
