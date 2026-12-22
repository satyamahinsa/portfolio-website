"use client";

import { useEffect, useRef, useState } from "react";
import { CircleAlert, ListFilter, LoaderCircle, Plus, RotateCcw } from "lucide-react";
import { BinRow } from "../bins";
import { downloadText, type Classify } from "../classifier/client";
import { problemWith } from "../classifier/files";
import { evaluation, metadata } from "../classifier/model";
import { percent } from "../classifier/prediction";
import type { Prediction } from "../classifier/types";
import { CameraButton } from "../Camera";
import { PhotoButton, PhotoPicker, primaryButton } from "../PhotoPicker";
import { pickBins } from "./choices";
import { Court } from "./Court";
import type { Outcome } from "./physics";
import { Result } from "./Result";
import type { Verdict } from "./Verdict";

const HELP = "Pull the photo down, aim with the dots, let go. Or use the arrow keys and Enter.";
const MISSED = {
  short: "Too soft, it never reached the bins. Pull a little further.",
  over: "Too hard, it flew over the bins. Pull a little less.",
  wide: "It landed beside the bins. Change the angle and try again.",
};

const EXAMPLES = ["glass", "paper", "plastic", "shoes", "trash"]; // the real five depend on the photo

type Round = { prediction: Prediction; crop: string; bins: string[] };

/** One photo, five bins, one throw. The prediction is ready before the throw but stays hidden until it lands. */
export function ThrowOne({ classify, download }: { classify: Classify; download: number | null }) {
  const [round, setRound] = useState<Round | null>(null);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState(HELP);
  const [landed, setLanded] = useState<{ bin: string; verdict: Verdict } | null>(null);
  const latest = useRef(0); // ignores the answer for a photo that was already replaced
  const result = useRef<HTMLElement>(null);

  useEffect(() => {
    if (landed) result.current?.focus({ preventScroll: true });
  }, [landed]);
  useEffect(() => () => void (round && URL.revokeObjectURL(round.crop)), [round]);

  const load = async ([file]: File[]) => {
    if (!file) return;
    const mine = ++latest.current;
    const problem = problemWith(file);
    setRound(null);
    setLanded(null);
    setMessage(HELP);
    setError(problem ?? "");
    setWorking(!problem);
    if (problem) return;
    try {
      const prediction = await classify(file);
      if (mine !== latest.current) return;
      setRound({ prediction, crop: URL.createObjectURL(prediction.crop), bins: pickBins(prediction.scores) });
    } catch (e) {
      if (mine === latest.current) setError((e as Error).message);
    }
    if (mine === latest.current) setWorking(false);
  };

  const onOutcome = (outcome: Outcome) => {
    if (outcome.kind !== "in") return setMessage(MISSED[outcome.kind]);
    const { scores, sure } = round!.prediction;
    const answer = `${scores[0].label}, ${percent(scores[0].p)} sure`;
    const text = {
      right: `Correct! It landed in the ${outcome.label} bin, and the model also says ${answer}.`,
      wrong: `Wrong bin. It landed in the ${outcome.label} bin, but the model says ${answer}.`,
      unsure: `It landed in the ${outcome.label} bin. The model isn't sure about this one, so nothing is right or wrong.`,
    };
    const verdict = !sure ? "unsure" : outcome.label === scores[0].label ? "right" : "wrong";
    setLanded({ bin: outcome.label, verdict });
    setMessage(`${text[verdict]} Details are below.`);
  };

  const again = () => {
    setLanded(null);
    setMessage(HELP);
  };

  if (!round)
    return (
      <div>
        {error && (
          <p role="alert" className="mb-4 flex items-start gap-3 rounded-2xl border border-line bg-bg p-4">
            <CircleAlert className="mt-0.5 size-5 shrink-0 text-amber-800 dark:text-amber-300" aria-hidden />
            {error}
          </p>
        )}
        {working ? (
          <p role="status" className="flex items-center justify-center gap-3 px-6 py-24">
            <LoaderCircle className="size-5 text-accent motion-safe:animate-spin" aria-hidden /> {download === null ? "Setting up the bins…" : downloadText(download)}
          </p>
        ) : (
          <PhotoPicker hint="One photo. JPG, PNG, or WebP, up to 10 MB." onFiles={load}>
            <BinRow labels={EXAMPLES} />
          </PhotoPicker>
        )}
      </div>
    );

  const best = round.prediction.scores[0].label;

  return (
    <div>
      <div>
        <div className="mb-3 flex min-h-11 flex-wrap items-center justify-between gap-3 px-1 sm:mb-4 sm:px-0">
          {/* Room for three lines on a phone, so a new message never moves the court. */}
          <p role="status" className="min-h-17 max-w-[64ch] flex-[1_1_15rem] text-sm leading-relaxed text-muted sm:min-h-0">
            {message}
          </p>
          <div className="flex flex-wrap gap-2">
            <CameraButton onFiles={load}>Camera</CameraButton>
            <PhotoButton quiet onFiles={load}>
              <Plus className="size-4" aria-hidden /> New photo
            </PhotoButton>
          </div>
        </div>
        <Court labels={round.bins} photo={round.crop} landed={landed?.bin ?? null} verdict={landed?.verdict} answer={best} onThrow={() => setMessage("")} onOutcome={onOutcome}>
          {landed && (
            <button type="button" onClick={again} className={primaryButton}>
              <RotateCcw className="size-4" aria-hidden /> Throw again
            </button>
          )}
        </Court>
      </div>

      {landed ? (
        <Result
          ref={result}
          prediction={round.prediction}
          picked={landed.bin}
          crop={round.crop}
          metadata={metadata}
          evaluation={evaluation}
        />
      ) : (
        <p className="mt-5 flex items-center justify-center gap-3 px-2 text-sm leading-relaxed text-muted">
          <ListFilter className="size-5 shrink-0" aria-hidden /> The full result shows up here once the photo lands in a bin.
        </p>
      )}
    </div>
  );
}
