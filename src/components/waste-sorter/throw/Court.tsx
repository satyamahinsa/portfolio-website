"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { Bin } from "../bins";
import { aim, firstPull, guide, limitPull, positionAt, start, type Court as Size, type Outcome, type Point, type Throw } from "./physics";
import { Mark, Words, type Verdict } from "./Verdict";

const RELEASE = 0.07; // seconds for the photo to snap back to its start before it flies
const MIN_PULL = 12; // a shorter drag is a change of mind, not a throw
const SHAKE = { x: [0, -7, 7, -5, 5, -2, 0] };
const HOP = { y: [0, -10, 0, -3, 0] };

type Props = {
  labels: string[];
  photo: string;
  landed: string | null;
  verdict?: Verdict; // known once the photo has landed
  answer: string; // the bin the model would pick
  onThrow: () => void;
  onOutcome: (outcome: Outcome) => void;
  children?: React.ReactNode;
};

/**
 * The court, seen from behind the thrower. The bins are HTML, the guide is drawn on a canvas,
 * and the photo is moved directly instead of through React state, so every frame stays cheap.
 */
export function Court({ labels, photo, landed, verdict, answer, onThrow, onOutcome, children }: Props) {
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const pull = useRef<Point>({ x: 0, y: 0 });
  const grab = useRef<Point | null>(null); // where the finger took hold
  const flight = useRef<{ frame: number; timer: number } | null>(null);
  const [target, setTarget] = useState<string | null>(null); // the bin a photo in the air is about to fall into
  const reducedMotion = useReducedMotion();

  const measure = (): Size | null => {
    const area = stage.current?.getBoundingClientRect();
    if (!area?.width || !button.current) return null;
    const rims = [...stage.current!.querySelectorAll<HTMLElement>("[data-rim]")].map((el) => ({ label: el.dataset.rim!, box: el.getBoundingClientRect() }));
    return {
      width: area.width,
      height: area.height,
      rim: rims[0].box.top - area.top,
      photo: button.current.offsetWidth,
      slots: rims.map(({ label, box }) => ({ label, left: box.left - area.left, right: box.right - area.left })),
    };
  };

  const put = (at: Point & { size?: number }, behind = false) => {
    const el = button.current!;
    el.style.transform = `translate(${at.x}px, ${at.y}px) translate(-50%, -50%) scale(${(at.size ?? el.offsetWidth) / el.offsetWidth})`;
    el.style.zIndex = behind ? "5" : "20";
  };

  const clear = () => {
    const el = canvas.current;
    el?.getContext("2d")?.clearRect(0, 0, el.width, el.height);
  };

  /** Draws the band and the dots for the current pull. */
  const draw = (court: Size) => {
    const el = canvas.current!;
    const ctx = el.getContext("2d");
    if (!ctx) return;
    const ratio = window.devicePixelRatio || 1;
    el.width = Math.round(court.width * ratio);
    el.height = Math.round(court.height * ratio);
    ctx.scale(ratio, ratio);
    const from = start(court);
    ctx.strokeStyle = ctx.fillStyle = getComputedStyle(el).color;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(from.x + pull.current.x, from.y + pull.current.y);
    ctx.lineTo(from.x, from.y);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(from.x, from.y, 6, 0, 2 * Math.PI);
    ctx.stroke();
    for (const dot of guide(aim(court, pull.current))) {
      ctx.beginPath();
      ctx.arc(dot.x, dot.y, (6.5 * dot.size) / court.photo, 0, 2 * Math.PI);
      ctx.fill();
    }
  };

  const setPull = (court: Size, next: Point) => {
    pull.current = limitPull(court, next);
    const from = start(court);
    put({ x: from.x + pull.current.x, y: from.y + pull.current.y });
    if (pull.current.y > MIN_PULL) draw(court);
    else clear();
  };

  const restInBin = (court: Size, label: string) => {
    const slot = court.slots.find((s) => s.label === label);
    if (slot) put({ x: (slot.left + slot.right) / 2, y: court.rim - 8, size: Math.min(court.photo * 0.65, (slot.right - slot.left) * 0.6) }, true);
  };

  /** Puts everything in its resting place, for a new photo, a new throw, or a new window size. */
  const settle = useEffectEvent(() => {
    if (flight.current) return;
    const court = measure();
    if (!court) return;
    if (landed) restInBin(court, landed);
    else setPull(court, pull.current); // keeps an aim that is already under way
  });
  const stop = () => {
    if (!flight.current) return;
    cancelAnimationFrame(flight.current.frame);
    clearTimeout(flight.current.timer);
    flight.current = null;
  };

  useEffect(() => {
    if (button.current) button.current.style.transition = "none";
    settle();
    const watcher = new ResizeObserver(() => settle());
    watcher.observe(stage.current!);
    return () => watcher.disconnect();
  }, [labels, landed]);
  useEffect(() => stop, []);

  const finish = (court: Size, thrown: Throw) => {
    const { outcome } = thrown;
    const el = button.current!;
    const report = () => {
      flight.current = null;
      setTarget(null);
      onOutcome(outcome);
    };
    if (outcome.kind === "in") {
      el.style.transition = reducedMotion ? "none" : "transform 260ms cubic-bezier(0.3, 1.7, 0.6, 1)"; // a small bounce
      restInBin(court, outcome.label);
      flight.current = { frame: 0, timer: window.setTimeout(report, reducedMotion ? 0 : 280) };
    } else {
      flight.current = {
        frame: 0,
        timer: window.setTimeout(() => {
          report();
          setPull(court, { x: 0, y: 0 });
        }, 350),
      };
    }
  };

  const release = () => {
    const court = measure();
    if (!court || flight.current || landed) return;
    if (pull.current.y <= MIN_PULL) return setPull(court, { x: 0, y: 0 });

    const from = pull.current;
    pull.current = { x: 0, y: 0 };
    const thrown = aim(court, from);
    const { kind } = thrown.outcome;
    // A miss lands on the floor, level with the bins.
    const end = kind === "in" || kind === "short" ? thrown.arrival : thrown.peak + Math.sqrt((2 * (court.rim + 70 - positionAt(thrown, thrown.peak).y)) / thrown.g);
    const show = (t: number) => put(positionAt(thrown, t), kind !== "short" && t > thrown.peak); // falling in, or behind the bins
    onThrow();
    if (thrown.outcome.kind === "in") setTarget(thrown.outcome.label);
    clear();
    button.current!.style.transition = "none";

    if (reducedMotion) {
      show(end);
      return finish(court, thrown);
    }
    let began: number | null = null;
    const step = (now: number) => {
      began ??= now;
      const t = (now - began) / 1000 - RELEASE;
      if (t < 0) {
        const left = -t / RELEASE;
        put({ x: thrown.start.x + from.x * left, y: thrown.start.y + from.y * left });
      } else show(Math.min(t, end));
      if (t >= end) return finish(court, thrown);
      flight.current = { frame: requestAnimationFrame(step), timer: 0 };
    };
    flight.current = { frame: requestAnimationFrame(step), timer: 0 };
  };

  const onPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (flight.current || landed || e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    grab.current = { x: e.clientX - pull.current.x, y: e.clientY - pull.current.y };
    e.currentTarget.style.transition = "none";
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const court = grab.current && measure();
    if (court) setPull(court, { x: e.clientX - grab.current!.x, y: e.clientY - grab.current!.y });
  };
  const onPointerUp = () => {
    if (!grab.current) return;
    grab.current = null;
    release();
  };
  const onPointerCancel = () => {
    grab.current = null;
    const court = measure();
    if (court && !flight.current && !landed) setPull(court, { x: 0, y: 0 });
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    // Left and right point the throw, which is the opposite of the pull.
    const moves: Record<string, Point> = { ArrowLeft: { x: 1, y: 0 }, ArrowRight: { x: -1, y: 0 }, ArrowUp: { x: 0, y: 2 }, ArrowDown: { x: 0, y: -2 } };
    const move = moves[e.key];
    const throwing = e.key === "Enter" || e.key === " ";
    if (!move && !throwing) return;
    e.preventDefault();
    if (flight.current || landed || grab.current) return;
    const court = measure();
    if (!court) return;
    if (pull.current.y <= MIN_PULL) setPull(court, firstPull(court));
    else if (throwing) release();
    else setPull(court, { x: pull.current.x + move.x * 2, y: pull.current.y + move.y });
  };

  // The photo and its bin move as one.
  const reaction = reducedMotion ? undefined : verdict === "wrong" ? SHAKE : verdict === "right" ? HOP : undefined;
  const toneOf = (label: string) => (!verdict ? undefined : label === landed ? verdict : verdict === "wrong" && label === answer ? "answer" : undefined);

  return (
    <div ref={stage} className="relative isolate h-125 overflow-clip rounded-[1.25rem] sm:h-140">
      <div aria-hidden className="absolute inset-x-0 bottom-0 top-40 rounded-[1.25rem] bg-surface-2 sm:top-51" />
      {/* The top of this list is level with the openings; the lids stick out above it. */}
      {/* On a phone every second name sits lower, because "Cardboard" is wider than its bin. */}
      <ul aria-label="Bins" className="pointer-events-none absolute inset-x-1 top-30 z-10 mx-auto grid max-w-160 grid-cols-5 gap-1 sm:top-32 sm:gap-2">
        {labels.map((label) => (
          <li key={label} className="group relative">
            <motion.div className="flex flex-col max-sm:group-even:[&>span:last-child]:mt-6" animate={landed === label ? reaction : undefined} transition={{ duration: 0.5 }}>
              <Bin label={label} tone={toneOf(label)} open={label === (landed ?? target)} wait={landed ? 0 : 0.25} className="-mt-[35%]" />
            </motion.div>
            {verdict && landed === label && <Mark verdict={verdict} />}
          </li>
        ))}
      </ul>
      <canvas ref={canvas} aria-hidden className="pointer-events-none absolute inset-0 z-15 size-full text-accent" />
      <button
        ref={button}
        type="button"
        aria-label={landed ? `Your photo, in the ${landed} bin` : "Your photo. Arrow keys aim, Enter throws."}
        aria-disabled={landed !== null}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerCancel}
        onKeyDown={onKeyDown}
        className={`absolute left-0 top-0 size-18 touch-none select-none rounded-2xl sm:size-23 ${landed ? "cursor-default" : "cursor-grab active:cursor-grabbing"}`}
      >
        <motion.img
          src={photo}
          alt=""
          draggable={false}
          animate={reaction}
          transition={{ duration: 0.5 }}
          className="size-full rounded-2xl border-2 border-white object-cover shadow-[0_6px_18px_rgb(10_20_50/0.2)]"
        />
      </button>
      {verdict && <Words verdict={verdict} answer={answer} />}
      {children && <div className="absolute inset-x-0 top-[76%] z-30 flex -translate-y-1/2 flex-wrap justify-center gap-2">{children}</div>}
    </div>
  );
}
