// XLM-RoBERTa's tokenizer for cleaned text: every word is split into the pieces that are most likely together.
// The list only holds pieces made of a to z and 0 to 9, because clean.ts removes everything else.

const [START, END, UNKNOWN] = [0, 2, 3];
const FIRST = 4; // the first piece in the file
const MAX_TOKENS = 128;

export function createTokenizer(file: string) {
  const pieces = new Map<string, { id: number; score: number }>();
  let longest = 0;
  file.split("\n").forEach((line, i) => {
    const [piece, score] = line.split(" ");
    pieces.set(piece, { id: i + FIRST, score: Number(score) });
    longest = Math.max(longest, piece.length);
  });

  const split = (word: string) => {
    const text = `▁${word}`;
    const best: { score: number; from: number; id: number }[] = [{ score: 0, from: 0, id: UNKNOWN }];
    for (let end = 1; end <= text.length; end++) {
      best[end] = { score: -Infinity, from: end - 1, id: UNKNOWN };
      for (let from = Math.max(0, end - longest); from < end; from++) {
        const piece = pieces.get(text.slice(from, end));
        if (piece && best[from].score + piece.score > best[end].score) best[end] = { score: best[from].score + piece.score, from, id: piece.id };
      }
    }
    const ids: number[] = [];
    for (let end = text.length; end > 0; end = best[end].from) ids.unshift(best[end].id);
    return ids;
  };

  return (text: string) => [START, ...text.split(" ").filter(Boolean).flatMap(split).slice(0, MAX_TOKENS - 2), END];
}
