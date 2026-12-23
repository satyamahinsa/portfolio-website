import evaluation from "./evaluation.json";

// evaluation.json is written by tests/online-gambling-poster-classification/summarize.py. Don't edit it by hand.
const { posters, gambling, caught, false_alarms } = evaluation;
const share = (part: number, whole: number) => `${((100 * part) / whole).toFixed(1)}%`;

const wrong = gambling - caught + false_alarms;

/** The headline numbers of the version on this page. */
export const results = {
  posters,
  correct: posters - wrong,
  falseAlarms: false_alarms,
  accuracy: share(posters - wrong, posters),
  caught: share(caught, gambling),
  precision: share(caught, caught + false_alarms),
};

/** The original model of the desktop app on the same posters, as published in the paper. */
export const original = { accuracy: "96.2%", correct: 481 };
