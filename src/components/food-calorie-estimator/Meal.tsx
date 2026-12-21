"use client";

import { useState } from "react";
import { ChevronDown, TriangleAlert } from "lucide-react";
import { estimate, kcalRange, type Food, type Range } from "./estimate";
import { DishPicker } from "./DishPicker";

export type Dish = {
  food: Food;
  grams: number | null;
  unsure: boolean; // the model wasn't sure; the guesses next to the meal settle it
};

const MAX_GRAMS = 2000;
const steps = [
  { label: "½ portion", by: 0.5 },
  { label: "1 portion", by: 1 },
  { label: "1½ portions", by: 1.5 },
];

const SourceLink = ({ href, children }: { href: string; children: React.ReactNode }) => (
  <a href={href} target="_blank" rel="noreferrer" className="text-accent underline underline-offset-4">
    {children}
  </a>
);

/** The dish from the photo: its calories, protein, fat, and carbs, the portion, and where each number comes from. */
export function Meal({
  dish,
  foods,
  range,
  onChange,
}: {
  dish: Dish;
  foods: Food[];
  range: Range;
  onChange: (change: Partial<Dish>) => void;
}) {
  const [picking, setPicking] = useState(false);
  const { food, grams } = dish;
  const e = estimate(food, grams, range);

  const pick = (next: Food) => {
    setPicking(false);
    // Same dish: the visitor confirmed it, so their grams stay.
    onChange(next.class_id === food.class_id ? { unsure: false } : { food: next, grams: next.portion_g, unsure: false });
  };
  const setGrams = (value: string) => {
    const g = Number(value);
    onChange({ grams: value === "" || Number.isNaN(g) ? null : Math.min(MAX_GRAMS, Math.max(0, g)) });
  };

  const macros = [
    { name: "Protein", value: e?.protein },
    { name: "Fat", value: e?.fat },
    { name: "Carbs", value: e?.carbs },
  ];

  return (
    <div className="rounded-[1.25rem] border border-accent/40 bg-surface p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          aria-expanded={picking}
          aria-label={`${food.name}, change dish`}
          onClick={() => setPicking((p) => !p)}
          className="flex min-h-11 items-center gap-1.5 text-left text-lg font-semibold leading-snug hover:text-accent"
        >
          {food.name}
          <ChevronDown className={`size-4 shrink-0 text-muted transition-transform ${picking ? "rotate-180" : ""}`} aria-hidden />
        </button>
        {dish.unsure && (
          <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-900 dark:bg-amber-300/15 dark:text-amber-200">
            Unsure
          </span>
        )}
      </div>
      {picking && <DishPicker foods={foods} label={`Replace ${food.name} with`} onPick={pick} onClose={() => setPicking(false)} />}

      <div aria-live="polite" className="mt-3">
        <p className="text-sm text-muted">Estimated calories</p>
        {e ? (
          <p className="text-3xl font-semibold tracking-tight tabular-nums">
            <span data-testid="total-kcal">{kcalRange(e)}</span> <span className="text-lg font-medium">kcal</span>
          </p>
        ) : (
          <p className="mt-1 font-medium">Not counted yet. Enter the weight below.</p>
        )}
        {dish.unsure && <p className="mt-1 text-sm text-muted">Based on a guess. Confirm the dish in the guesses first.</p>}

        <dl className="mt-4 grid grid-cols-3 gap-2">
          {macros.map((m) => (
            <div key={m.name} className="rounded-xl bg-surface-2 px-3 py-2.5">
              <dt className="text-[13px] text-muted">{m.name}</dt>
              <dd className="text-xl font-semibold tracking-tight tabular-nums">{m.value === undefined ? "–" : `${Math.round(m.value)} g`}</dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="mt-5 border-t border-line pt-4">
        <p className="text-sm font-medium">Portion</p>
        <div className="mt-1 flex items-center gap-3">
          {food.portion_g ? (
            <input
              type="range"
              aria-label={`${food.name} portion`}
              aria-valuetext={`${grams ?? 0} grams`}
              min={0}
              max={Math.max(food.portion_g * 2, grams ?? 0)}
              step={food.portion_g >= 50 ? 5 : 1}
              value={grams ?? 0}
              onChange={(ev) => setGrams(ev.target.value)}
              className="h-8 min-w-0 flex-1 accent-(--accent)"
            />
          ) : (
            <p className="flex-1 text-sm text-muted">No sourced portion yet. Enter the weight yourself.</p>
          )}
          <label className="flex items-center gap-1.5 text-sm text-muted">
            <input
              type="number"
              inputMode="numeric"
              aria-label={`${food.name} grams`}
              min={0}
              max={MAX_GRAMS}
              value={grams ?? ""}
              onChange={(ev) => setGrams(ev.target.value)}
              className="h-9 w-18 rounded-xl border border-line bg-bg px-2 text-right text-base tabular-nums text-fg sm:text-sm"
            />
            g
          </label>
        </div>
        {food.portion_g && (
          <div className="mt-2 flex flex-wrap gap-2">
            {steps.map((s) => {
              const g = Math.round(food.portion_g! * s.by);
              return (
                <button
                  key={s.label}
                  type="button"
                  aria-pressed={grams === g}
                  onClick={() => onChange({ grams: g })}
                  className={`min-h-9 rounded-full border px-3 text-sm transition-colors ${
                    grams === g ? "border-accent bg-accent-soft text-fg" : "border-line hover:border-accent hover:text-accent"
                  }`}
                >
                  {s.label}
                </button>
              );
            })}
          </div>
        )}
      </div>

      <p className="mt-5 flex items-start gap-2 text-sm">
        <TriangleAlert className="mt-0.5 size-4 shrink-0 text-amber-800 dark:text-amber-300" aria-hidden />
        <span>Rough estimate, not validated, and not medical advice. Sauces, absorbed oil, and hidden ingredients can&apos;t be seen in a photo.</span>
      </p>
      <div className="mt-3 space-y-1 text-[13px] leading-normal text-muted">
        <p>
          Nutrition{food.method === "proxy" ? " (closest match)" : food.method === "recipe" ? " (from a recipe)" : ""}: {food.nutrition.entry},{" "}
          {food.nutrition.links.map((href, i) => (
            <span key={href}>
              {i > 0 && " and "}
              <SourceLink href={href}>{i === 0 ? food.nutrition.source : "a second entry"}</SourceLink>
            </span>
          ))}
          .
        </p>
        {food.portion_g && (
          <p>
            {food.portion_from ? (
              <>
                Portion: borrowed from a similar dish, <SourceLink href={food.portion_from.link}>{food.portion_from.entry}</SourceLink>.
              </>
            ) : (
              "Portion: the usual amount listed in the same entry. For some dishes that is a single piece."
            )}
          </p>
        )}
      </div>
    </div>
  );
}
