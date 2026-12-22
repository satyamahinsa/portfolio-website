import type { Metadata, Score } from "./types";

/** Turns the model's raw outputs into probabilities. The temperature tones down its overconfidence. */
export function softmax(logits: ArrayLike<number>, temperature: number): number[] {
  const scaled = Array.from(logits, (v) => v / temperature);
  const highest = Math.max(...scaled);
  const powers = scaled.map((v) => Math.exp(v - highest));
  const sum = powers.reduce((a, b) => a + b, 0);
  return powers.map((v) => v / sum);
}

/** Pairs each probability with its label, highest first, and checks the winner against the threshold. */
export function rank(probabilities: number[], { labels, threshold }: Pick<Metadata, "labels" | "threshold">): { scores: Score[]; sure: boolean } {
  const scores = probabilities.map((p, i) => ({ label: labels[i], p })).sort((a, b) => b.p - a.p);
  return { scores, sure: scores[0].p >= threshold };
}

export function percent(p: number): string {
  if (p < 0.005) return "<1%";
  if (p >= 0.995 && p < 1) return ">99%";
  return `${Math.round(p * 100)}%`;
}
