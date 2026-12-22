import table from "./foods.json";
import type { Food, Range } from "./estimate";

// foods.json is written by `python -m src.run 04` in the food-calorie-estimator project. Don't edit it by hand.
export const foods: Food[] = table.foods;
export const range = table.range as unknown as Range;
export const foodById = new Map(foods.map((f) => [f.class_id, f]));
