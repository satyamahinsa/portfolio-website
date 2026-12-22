import type { Ref } from "react";
import { title } from "../bins";
import { percent } from "../classifier/prediction";
import type { Evaluation, Metadata, Prediction } from "../classifier/types";

const CLOSE = 0.2; // a smaller lead than this is called a close call

/** One or two sentences that say what happened, in words. */
export function summary({ scores, sure }: Prediction, picked: string): string {
  const [first, second] = scores;
  const yours = picked === first.label ? `You picked ${picked} too.` : `You picked ${picked}.`;
  if (!sure) return `${yours} The model's best guesses are ${first.label} at ${percent(first.p)} and ${second.label} at ${percent(second.p)}.`;
  if (percent(second.p) === "<1%") return `${yours} No other category came close.`;
  const runnerUp = `${second.label} came second at ${percent(second.p)}.`;
  return `${yours} ${first.p - second.p < CLOSE ? `It was a close call: ${runnerUp}` : title(runnerUp)}`;
}

function Row({ name, children }: { name: string; children: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-4 border-t border-line py-2.5 text-sm">
      <dt className="text-muted">{name}</dt>
      <dd className="text-right tabular-nums">{children}</dd>
    </div>
  );
}

function Metric({ name, value, children }: { name: string; value: string; children: React.ReactNode }) {
  return (
    <div className="border-t border-line py-3 text-sm">
      <dt className="flex items-baseline justify-between gap-3">
        {name} <strong className="text-lg font-bold leading-none text-accent tabular-nums">{value}</strong>
      </dt>
      <dd className="mt-1 leading-normal text-muted">{children}</dd>
    </div>
  );
}

type Props = {
  ref?: Ref<HTMLElement>;
  prediction: Prediction;
  picked: string;
  crop: string;
  metadata: Metadata;
  evaluation: Evaluation;
};

/** Everything about one prediction. Numbers about the model itself always come from evaluation.json. */
export function Result({ ref, prediction, picked, crop, metadata, evaluation }: Props) {
  const { scores, sure, width, height, ms } = prediction;
  const best = scores[0];
  const tested = evaluation.per_class.find((c) => c.label === best.label)!;

  return (
    <section ref={ref} tabIndex={-1} aria-label="Result" className="mt-7 border-t border-line px-1 pt-7 outline-none sm:px-2">
      <div className="mb-7 flex flex-wrap items-center justify-between gap-5">
        <div className="min-w-0 flex-[1_1_16rem]">
          <p className="text-sm text-muted">The model says</p>
          <h2 className="mt-1 text-3xl font-semibold leading-tight tracking-tight">{sure ? `${title(best.label)}, ${percent(best.p)} sure` : "Not sure"}</h2>
          <p className="mt-2.5 max-w-[60ch] leading-relaxed text-muted">{summary(prediction, picked)}</p>
        </div>
        <a
          href="#method"
          className="inline-flex min-h-11 items-center rounded-full border border-line px-5 text-sm font-medium transition-colors hover:bg-surface-2"
        >
          See the full evaluation
        </a>
      </div>

      <div className="grid gap-9 md:grid-cols-2 lg:grid-cols-3">
        <section>
          <h3 className="mb-4 font-semibold">All ten categories</h3>
          <ul>
            {scores.map((s, i) => (
              <li key={s.label} className={`grid min-h-7.5 grid-cols-[5.5rem_1fr_2.75rem] items-center gap-3 text-sm ${i ? "" : "font-semibold"}`}>
                <span>{title(s.label)}</span>
                <span aria-hidden className="h-2 overflow-hidden rounded-full bg-surface-2">
                  <span className={`block h-full rounded-full ${i ? "bg-[#8b98b8] dark:bg-[#55617f]" : "bg-accent"}`} style={{ width: `${s.p * 100}%` }} />
                </span>
                <span className="text-right tabular-nums">{percent(s.p)}</span>
              </li>
            ))}
          </ul>
        </section>

        <section>
          <h3 className="mb-4 font-semibold">How good it is at {best.label}</h3>
          <dl>
            <Metric name="Precision" value={percent(tested.precision)}>
              When it says {best.label}, how often that is right.
            </Metric>
            <Metric name="Recall" value={percent(tested.recall)}>
              Of all real {best.label} photos, how many it finds.
            </Metric>
            <Metric name="F1" value={tested.f1.toFixed(2)}>
              Both of the above in one number. 1.00 is perfect.
            </Metric>
            <Metric name="Mixed up most with" value={tested.confused_with ? title(tested.confused_with) : "Nothing"}>
              Measured on {tested.photos} {best.label} photos it never saw, so this is about the model, not about your photo.
            </Metric>
          </dl>
        </section>

        <section className="md:col-span-2 lg:col-span-1">
          <h3 className="mb-4 font-semibold">About this prediction</h3>
          <div className="mb-4 flex items-center gap-4">
            {/* eslint-disable-next-line @next/next/no-img-element -- a local photo that must not leave the browser */}
            <img src={crop} alt="The part of your photo the model looked at" className="size-22 shrink-0 rounded-2xl border border-line object-cover" />
            <p className="text-sm leading-normal text-muted">
              The square the model saw, {metadata.input_size} by {metadata.input_size} pixels. If the item is cut off, try another photo.
            </p>
          </div>
          <dl>
            <Row name="Your photo">
              {width} by {height} pixels
            </Row>
            <Row name="Needed to pick a bin">{percent(metadata.threshold)} or more</Row>
            <Row name="Time to classify">{Math.round(ms)} ms</Row>
            <Row name="Model">
              {metadata.name}, {metadata.version}
            </Row>
            <Row name="Runs on">This device</Row>
          </dl>
        </section>
      </div>
    </section>
  );
}
