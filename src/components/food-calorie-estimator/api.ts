import type { Food, Range } from "./estimate";

// Set at build time. Without it, production shows "not online yet" instead of calling a wrong address.
const BASE =
  process.env.NEXT_PUBLIC_FOOD_CALORIE_ESTIMATOR_API ??
  (process.env.NODE_ENV === "production" ? "" : "http://127.0.0.1:7860");

export type Detected = {
  class_id: string;
  confidence: number;
  uncertain: boolean;
  alternatives: { class_id: string; confidence: number }[];
};

export type FoodTable = { foods: Food[]; range: Range };

/** An error whose message can be shown to the visitor as is. */
export class UserError extends Error {}

const messages: Record<string, string> = {
  too_large: "That photo is over 8 MB. Try a smaller one.",
  too_many_pixels: "That photo's resolution is too high. Try a smaller one.",
  not_an_image: "That file isn't a JPEG, PNG, or WebP photo.",
  corrupt_image: "That photo is damaged or incomplete. Try another one.",
  rate_limited: "Too many photos in a short time. Wait a minute, then try again.",
};

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Loads the food table. Keeps trying for a while, because a sleeping server refuses the first calls. */
export async function getFoods(attempts = 12, pause = 4000): Promise<FoodTable> {
  if (!BASE) throw new UserError("The estimator isn't online yet. Check back soon.");
  for (let i = 1; ; i++) {
    try {
      const r = await fetch(`${BASE}/api/foods`);
      if (r.ok) return (await r.json()) as FoodTable;
    } catch {
      // Network error: same handling as a server that isn't ready.
    }
    if (i >= attempts) throw new UserError("Couldn't reach the server. Try again in a few minutes.");
    await wait(pause);
  }
}

/** Returns the one dish the model saw, with its top three guesses. */
export async function analyze(photo: Blob): Promise<Detected> {
  const body = new FormData();
  body.append("image", photo, "photo.jpg"); // the original file name never leaves the device
  let r: Response;
  try {
    r = await fetch(`${BASE}/api/analyze`, { method: "POST", body });
  } catch {
    throw new UserError("Couldn't reach the server. Try again in a few minutes.");
  }
  const data = await r.json().catch(() => null);
  if (!r.ok || !data?.items?.length) {
    throw new UserError(messages[data?.error?.code] ?? "Something went wrong on the server. Try again.");
  }
  return data.items[0] as Detected;
}
