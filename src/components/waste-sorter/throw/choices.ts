import type { Score } from "../classifier/types";

const BINS = 5; // ten would be too crowded on a phone

function shuffle<T>(list: T[], random: () => number): T[] {
  const all = [...list];
  for (let i = all.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [all[i], all[j]] = [all[j], all[i]];
  }
  return all;
}

/** The model's two best guesses and three others, in random order. */
export function pickBins(scores: Score[], random: () => number = Math.random): string[] {
  const labels = scores.map((s) => s.label);
  return shuffle([...labels.slice(0, 2), ...shuffle(labels.slice(2), random).slice(0, BINS - 2)], random);
}
