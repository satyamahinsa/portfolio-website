export const isGambling = (p: number) => p > 0.5;

/** How sure the model is of its answer, in words. */
export function sureness(p: number) {
  const share = 100 * Math.max(p, 1 - p);
  return share > 99.9 ? "over 99.9%" : `${Math.floor(share)}%`;
}
