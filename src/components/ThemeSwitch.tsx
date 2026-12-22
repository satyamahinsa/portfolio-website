"use client";

// Auto / Day / Night theme switch shown in the navbar.

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { motion } from "motion/react";
import { Monitor, Moon, Sun } from "lucide-react";
import { applyMode, readMode, saveMode, type ThemeMode } from "./theme";

const options: { mode: ThemeMode; label: string; Icon: typeof Sun }[] = [
  { mode: "auto", label: "Auto", Icon: Monitor },
  { mode: "light", label: "Day", Icon: Sun },
  { mode: "dark", label: "Night", Icon: Moon },
];

export function ThemeSwitch({ className = "" }: { className?: string }) {
  // null until mounted: the saved choice only exists in the browser.
  const [mode, setMode] = useState<ThemeMode | null>(null);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reading localStorage after mount
    setMode(readMode());
  }, []);

  // Follow OS changes live while in Auto.
  useEffect(() => {
    if (mode !== "auto") return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => applyMode("auto");
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [mode]);

  const choose = (m: ThemeMode) => {
    setMode(m);
    saveMode(m);
    applyMode(m);
  };

  // Radio-group keyboard pattern: arrow keys move the choice and focus to the next/previous option.
  const onKeyDown = (e: KeyboardEvent, index: number) => {
    const step = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const next = (index + step + options.length) % options.length;
    choose(options[next].mode);
    buttons.current[next]?.focus();
  };

  const selected = mode ?? "auto";

  return (
    <div
      role="radiogroup"
      aria-label="Color theme"
      className={`relative flex items-center gap-0.5 rounded-full border border-line bg-surface/70 p-1 backdrop-blur ${className}`}
    >
      {options.map(({ mode: m, label, Icon }, i) => {
        const active = mode === m;
        return (
          <button
            key={m}
            ref={(el) => {
              buttons.current[i] = el;
            }}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={label}
            title={label}
            // Only the selected option is in the Tab order; arrows move between options.
            tabIndex={selected === m ? 0 : -1}
            onClick={() => choose(m)}
            onKeyDown={(e) => onKeyDown(e, i)}
            className={`relative z-10 grid size-7 place-items-center rounded-full transition-colors ${
              active ? "text-accent-fg" : "text-muted hover:text-fg"
            }`}
          >
            {active && (
              <motion.span
                layoutId="theme-pill"
                className="absolute inset-0 -z-10 rounded-full bg-accent"
                transition={{ type: "spring", stiffness: 500, damping: 38 }}
              />
            )}
            <Icon className="size-3.5" strokeWidth={2} />
          </button>
        );
      })}
    </div>
  );
}
