// The throw, in court pixels with y pointing down. The guide dots and the photo both
// use positionAt, so the photo always follows the dots the visitor saw.

export type Point = { x: number; y: number };
export type Slot = { label: string; left: number; right: number };
export type Court = {
  width: number;
  height: number;
  rim: number; // y of the bins' rims
  photo: number; // size of the photo before the throw
  slots: Slot[];
};

export type Outcome = { kind: "in"; label: string } | { kind: "short" } | { kind: "over" } | { kind: "wide" };

export type Throw = {
  start: Point;
  vx: number;
  vy: number;
  g: number;
  photo: number;
  peak: number; // seconds until the highest point
  arrival: number; // seconds until it crosses the rim on the way down, or is back at its start when too short
  outcome: Outcome;
};

const START = { x: 0.5, y: 0.72 }; // share of the court
const FAR = 0.65; // size of the photo when it reaches the bins
const GRAVITY = 2.7; // court heights per second, per second
const WEAKEST = 0.145; // the shortest pull that clears the rim, in court heights
const LONGEST = 0.2; // the longest pull, in court heights
const CEILING = 0.14; // a throw this far above the court (in court heights) flies over the bins
const SIDEWAYS = 0.0145; // sideways speed per pulled pixel, in widths of the whole row of bins per second
const GUIDE = 0.6; // the dots only show this share of the flight

export const start = (court: Court): Point => ({ x: court.width * START.x, y: court.height * START.y });

/** Keeps a pull within reach. Pulling up does nothing, because the photo only flies away from you. */
export function limitPull(court: Court, pull: Point): Point {
  const longest = court.height * LONGEST;
  return { x: Math.max(-longest, Math.min(longest, pull.x)), y: Math.max(0, Math.min(longest, pull.y)) };
}

/** A straight throw with comfortable power, where keyboard aiming begins. */
export const firstPull = (court: Court): Point => ({ x: 0, y: court.height * 0.16 });

export function aim(court: Court, pull: Point): Throw {
  const from = start(court);
  const g = GRAVITY * court.height;
  // The whole photo has to clear the rim, so its middle must rise a bit higher than the rim itself.
  const lowest = from.y - court.rim + (court.photo * FAR) / 2;
  const power = Math.sqrt(2 * g * lowest) / (WEAKEST * court.height);
  const row = court.slots[court.slots.length - 1].right - court.slots[0].left;
  const vx = -pull.x * SIDEWAYS * row;
  const vy = -pull.y * power;

  const peak = -vy / g;
  const rise = (vy * vy) / (2 * g);
  const thrown = { start: from, vx, vy, g, photo: court.photo, peak };
  if (rise < lowest) return { ...thrown, arrival: 2 * peak, outcome: { kind: "short" } };

  const arrival = peak + Math.sqrt((2 * (court.rim - (from.y - rise))) / g);
  if (rise > from.y + CEILING * court.height) return { ...thrown, arrival, outcome: { kind: "over" } };
  const x = from.x + vx * arrival;
  const slot = court.slots.find((s) => x >= s.left && x <= s.right);
  return { ...thrown, arrival, outcome: slot ? { kind: "in", label: slot.label } : { kind: "wide" } };
}

/** Where the photo is after t seconds, and how small it looks from there. */
export function positionAt(thrown: Throw, t: number): Point & { size: number } {
  const { start: from, vx, vy, g, photo, arrival } = thrown;
  const distance = arrival > 0 ? Math.min(1, t / arrival) : 0;
  return { x: from.x + vx * t, y: from.y + vy * t + 0.5 * g * t * t, size: photo * (1 - (1 - FAR) * distance) };
}

/** The dots that show the first part of the flight. */
export function guide(thrown: Throw, dots = 12) {
  return Array.from({ length: dots }, (_, i) => positionAt(thrown, (thrown.arrival * GUIDE * (i + 1)) / dots));
}
