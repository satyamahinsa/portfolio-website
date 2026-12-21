import { Reveal } from "@/components/motion";
import evaluation from "./evaluation.json";

const e = evaluation;
const pct = (v: number) => `${Math.round(v * 100)}%`;
const other = e.compared.find((m) => m.model !== e.model)!;
const own = e.compared.find((m) => m.model === e.model)!;
const names = (list: { name: string }[]) => list.slice(0, 2).map((c) => c.name.toLowerCase()).join(" and ");

const stats = [
  { value: pct(e.top1), label: "of photos named correctly on the first guess" },
  { value: pct(e.top3), label: "have the right name in the top three guesses" },
  { value: pct(e.accuracy_sure), label: "correct when the model isn't marked unsure" },
];

const stack = ["PyTorch", "ConvNeXt-Tiny", "ONNX Runtime", "FastAPI", "Next.js"];

/** Short introduction below the tool: what the project is and how well the model did. */
export function Intro() {
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <Reveal className="rounded-[1.5rem] border border-line bg-surface p-6 sm:p-7">
        <h2 className="text-sm font-medium uppercase tracking-[0.2em] text-muted">About the project</h2>
        <div className="mt-5 space-y-4 leading-relaxed">
          <p className="text-xl leading-snug tracking-tight">
            Looking up calories starts with knowing what the dish is called. This tool names the dish in a photo and estimates its calories.
          </p>
          <p className="text-muted">
            The model learned {e.dishes} dishes from around the world, from pho to pizza, using {e.train_photos.toLocaleString("en-US")} photos.
            Calories, protein, fat, and carbs come from published food tables, multiplied by a typical portion that you can change.
          </p>
          <p className="text-muted">
            Two models were trained. {own.model} is used here because it scored higher on the validation photos: {(own.top1 * 100).toFixed(1)}%,
            against {(other.top1 * 100).toFixed(1)}% for the smaller {other.model}.
          </p>
        </div>
        <ul aria-label="Tech stack" className="mt-6 flex flex-wrap gap-2">
          {stack.map((t) => (
            <li key={t} className="rounded-full border border-line px-3.5 py-1.5 text-sm">
              {t}
            </li>
          ))}
        </ul>
      </Reveal>

      <Reveal delay={0.08} className="rounded-[1.5rem] bg-navy p-6 text-white sm:p-7">
        <h2 className="text-sm font-medium uppercase tracking-[0.2em] text-white/70">Model results</h2>
        <p className="mt-5 text-white/80">Measured on {e.photos.toLocaleString("en-US")} test photos the model never saw.</p>
        <dl className="mt-5 grid gap-5 sm:grid-cols-3">
          {stats.map((s) => (
            <div key={s.label} className="flex flex-col-reverse justify-end gap-1 border-t border-white/15 pt-4">
              <dt className="text-sm leading-snug text-white/70">{s.label}</dt>
              <dd className="text-2xl font-semibold tracking-tight tabular-nums">{s.value}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-6 space-y-3 text-sm leading-relaxed text-white/80">
          <p>
            It does best on {names(e.best)}, and worst on {names(e.worst)}.
          </p>
          <p className="font-medium text-white">Portions and calories haven&apos;t been checked against weighed food, so treat them as rough estimates.</p>
        </div>
      </Reveal>
    </div>
  );
}
