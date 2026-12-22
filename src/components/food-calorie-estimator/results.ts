import evaluation from "./evaluation.json";

// evaluation.json is written by `python -m src.run 05` in the food-calorie-estimator project. Don't edit it by hand.
export { evaluation };

export const exact = (share: number) => `${(share * 100).toFixed(1)}%`;
export const count = (n: number) => n.toLocaleString("en-US");

/** The headline numbers as text. */
export const results = {
  accuracy: exact(evaluation.top1),
  topThree: exact(evaluation.top3),
  whenSure: exact(evaluation.accuracy_sure),
  unsure: exact(1 - evaluation.sure),
  photos: count(evaluation.photos),
  correct: count(evaluation.per_class.reduce((sum, c) => sum + Math.round(c.recall * c.photos), 0)),
};

/** What the visitor downloads with the first photo. */
export const modelSize = `${Math.round(evaluation.compared.find((m) => m.model === evaluation.model)!.size_mb)} MB`;
