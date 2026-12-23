// Cleans the text of a poster the same way as text_preprocessing.py of the project: the model was trained on text cleaned like this.

/** Common misreadings of words from gambling ads. */
const misread = {
  slot: "sl0t sloi slolt slote sllt 8lot stot syot",
  gacor: "cacor gacorri gacop gacob gacdr gacol gacoe qacor",
  jackpot: "jackpoi jackpor jackpoti jachpot jacrpot",
  maxwin: "maxwn maxwinl maxwln maxwon maxuin",
  bonus: "bomus b0nus bon0s bonu bcnus",
  deposit: "deposlt deposif depdsit dcposit doposit",
  member: "membe memeer menber meber",
  situs: "siius sitvs situs5 sittus",
  online: "onlne onllne onlime onlinne",
  olympus: "qlympus olympu olyhpus olympg",
  scatter: "scaiter scatier scattcr sgatter",
  terpercaya: "terpercay terperchya terpercayo tprrcaya",
  daftar: "dafiar daftae dafta",
  menang: "menanc menarg memenang",
  mahjong: "mahjonc maiong mahjongi",
  pragmatic: "pragmaiic pragmatig pragmanc",
  cashback: "cashbagk cfshback caxhback",
  qris: "0ris 4ris",
  thailand: "thailanz thalland thaiiland",
};
const corrected = new Map(Object.entries(misread).flatMap(([word, list]) => list.split(" ").map((wrong) => [wrong, word])));

// Python's \b and \S, which know letters outside a to z.
const letter = String.raw`[\p{L}\p{N}_]`;
const edge = `(?:(?<=${letter})(?!${letter})|(?<!${letter})(?=${letter}))`;
const address = new RegExp(String.raw`http\S+|www\.\S+|${edge}\S+\.(?:com|net|org|win|xyz|id)${edge}`, "gu");

/** What happened to a word: kept, corrected from a misreading, or removed because it says nothing about the poster. */
export type Word = { text: string; change?: "corrected" | "removed" };

export function clean(raw: string): Word[] {
  const plain = raw.normalize("NFKC").toLowerCase();
  const words: Word[] = [];
  const add = (part: string) => {
    for (const token of part.split(/[^a-z0-9]+/).filter(Boolean)) {
      const digits = token.replace(/[^0-9]/g, "").length;
      const word = corrected.get(token);
      if (token.length < 2 || digits / token.length > 0.5) words.push({ text: token, change: "removed" });
      else words.push(word ? { text: word, change: "corrected" } : { text: token });
    }
  };
  let at = 0;
  for (const found of plain.matchAll(address)) {
    add(plain.slice(at, found.index));
    words.push({ text: found[0], change: "removed" });
    at = found.index + found[0].length;
  }
  add(plain.slice(at));
  return words;
}

/** The text the model gets. */
export const joined = (words: Word[]) =>
  words
    .filter((w) => w.change !== "removed")
    .map((w) => w.text)
    .join(" ");
