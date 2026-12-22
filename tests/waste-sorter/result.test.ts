// The text of the result panel and of the evaluation section.
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { metadata } from "@/components/waste-sorter/classifier/model";
import type { Evaluation, Prediction } from "@/components/waste-sorter/classifier/types";
import { Method } from "@/components/waste-sorter/Method";
import { Result, summary } from "@/components/waste-sorter/throw/Result";

const prediction = (p: number[], sure = true): Prediction => ({
  scores: ["glass", "plastic", "metal"].map((label, i) => ({ label, p: p[i] })),
  sure,
  crop: new Blob(),
  width: 3024,
  height: 4032,
  ms: 41.6,
});

// Invented numbers, only to check that the page shows what the file says.
const evaluation: Evaluation = {
  photos: 1841,
  correct: 1700,
  macro_f1: 0.91,
  field: { photos: 100, correct: 77 },
  per_class: [
    { label: "plastic", precision: 0.81, recall: 0.79, f1: 0.8, photos: 240, confused_with: "glass", confused_photos: 24 },
    { label: "glass", precision: 0.93, recall: 0.88, f1: 0.9, photos: 260, confused_with: "plastic", confused_photos: 13 },
  ],
};

const text = (element: React.ReactElement) =>
  renderToStaticMarkup(element).replace(/<[^>]+>/g, " ").replace(/&#x27;/g, "'").replace(/&lt;/g, "<").replace(/\s+/g, " ");
const panel = (props: object) => text(createElement(Result, { prediction: prediction([0.71, 0.24, 0.05]), picked: "glass", crop: "x", metadata, evaluation, ...props }));

describe("the summary", () => {
  it("compares your pick with the model's", () => {
    expect(summary(prediction([0.71, 0.24, 0.05]), "glass")).toBe("You picked glass too. Plastic came second at 24%.");
    expect(summary(prediction([0.71, 0.24, 0.05]), "metal")).toBe("You picked metal. Plastic came second at 24%.");
  });
  it("leaves out a runner-up that had no chance", () => {
    expect(summary(prediction([0.997, 0.002, 0.001]), "metal")).toBe("You picked metal. No other category came close.");
  });
  it("points out a close call and an unsure model", () => {
    expect(summary(prediction([0.52, 0.41, 0.07]), "glass")).toContain("It was a close call: plastic came second at 41%.");
    expect(summary(prediction([0.4, 0.35, 0.25], false), "glass")).toContain("best guesses are glass at 40% and plastic at 35%");
  });
});

describe("the result panel", () => {
  it("shows the prediction, the evaluation of that category, and the details", () => {
    const shown = panel({});
    for (const part of ["Glass, 71% sure", "How good it is at glass", "Precision 93%", "Recall 88%", "F1 0.90", "Mixed up most with Plastic", "260 glass photos", "3024 by 4032 pixels", "42 ms"])
      expect(shown).toContain(part);
  });
  it("says so when the model is not sure", () => {
    expect(panel({ prediction: prediction([0.4, 0.35, 0.25], false) })).toContain("Not sure");
  });
});

it("lists the categories from best to worst, and the worst mix-up first", () => {
  const shown = text(createElement(Method, { e: evaluation }));
  expect(shown).toContain("right bin for 92.3%");
  expect(shown.indexOf("Glass 93%")).toBeLessThan(shown.indexOf("Plastic 81%"));
  expect(shown).toContain("Plastic taken for glass: 24 of 240");
  expect(shown.indexOf("Plastic taken for glass")).toBeLessThan(shown.indexOf("Glass taken for plastic"));
});
