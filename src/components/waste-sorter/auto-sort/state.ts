import { UNSURE } from "../bins";
import type { Prediction } from "../classifier/types";

export const MAX_PHOTOS = 50;

export type Item = {
  id: number;
  name: string;
  url: string; // the photo, then the square the model looked at
  status: "waiting" | "checking" | "moving" | "sorted" | "failed";
  prediction?: Prediction;
  bin?: string; // the bin the model chose
  error?: string;
};

export type Action =
  | { type: "add"; items: Item[] }
  | { type: "checking"; id: number }
  | { type: "predicted"; id: number; prediction: Prediction; url: string }
  | { type: "landed"; id: number }
  | { type: "land all" }
  | { type: "failed"; id: number; error: string }
  | { type: "reset" };

export function reducer(items: Item[], action: Action): Item[] {
  const change = (id: number, next: Partial<Item>) => items.map((item) => (item.id === id ? { ...item, ...next } : item));
  const land = (item: Item): Item => (item.status === "moving" ? { ...item, status: "sorted" } : item);
  switch (action.type) {
    case "add":
      return [...items, ...action.items];
    case "checking":
      return change(action.id, { status: "checking" });
    case "predicted": {
      const { prediction, url } = action;
      const bin = prediction.sure ? prediction.scores[0].label : UNSURE;
      return change(action.id, { status: "moving", prediction, url, bin });
    }
    case "landed":
      return items.map((item) => (item.id === action.id ? land(item) : item));
    case "land all":
      return items.map(land);
    case "failed":
      return change(action.id, { status: "failed", error: action.error });
    case "reset":
      return [];
  }
}
