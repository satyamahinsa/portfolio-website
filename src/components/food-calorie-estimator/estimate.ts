// Portion and calorie math. Mirrors src/nutrition.py in the estimator repo, so
// edits on the page give the same numbers as the API.

export type Per100g = {
  kcal_per_100g: number;
  protein_g: number;
  fat_g: number;
  carb_g: number;
};

export type Food = {
  class_id: string;
  name: string;
  per_100g: Per100g;
  portion_g: number | null; // null when no written source was found
  method: string; // direct, recipe, or proxy
  nutrition: { entry: string; source: string; links: string[] };
  portion_from: { entry: string; link: string } | null; // set when the weight is borrowed from a similar dish
};

export type Range = readonly [number, number];

export type Estimate = {
  low: number;
  high: number;
  protein: number;
  fat: number;
  carbs: number;
};

const zero: Estimate = { low: 0, high: 0, protein: 0, fat: 0, carbs: 0 };

/** Null when the dish can't be counted yet because it has no weight. */
export function estimate(food: Food, grams: number | null, range: Range): Estimate | null {
  if (grams === null) return null;
  const f = grams / 100;
  const kcal = food.per_100g.kcal_per_100g * f;
  return {
    low: kcal * range[0],
    high: kcal * range[1],
    protein: food.per_100g.protein_g * f,
    fat: food.per_100g.fat_g * f,
    carbs: food.per_100g.carb_g * f,
  };
}

export function total(items: (Estimate | null)[]): Estimate {
  return items.reduce<Estimate>(
    (sum, e) =>
      e
        ? {
            low: sum.low + e.low,
            high: sum.high + e.high,
            protein: sum.protein + e.protein,
            fat: sum.fat + e.fat,
            carbs: sum.carbs + e.carbs,
          }
        : sum,
    zero,
  );
}

export const kcalRange = (e: Estimate) => `${Math.round(e.low)}–${Math.round(e.high)}`;
