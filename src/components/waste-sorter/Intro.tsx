import { Reveal } from "@/components/motion";
import { evaluation as e, metadata, results } from "./classifier/model";

const STRONG_F1 = 0.9;
const strong = e.per_class.filter((c) => c.f1 > STRONG_F1).length;

const stats = [
  { value: results.macroF1, label: "macro-F1, the average score when every category counts the same" },
  { value: `${strong} of ${e.per_class.length}`, label: `categories score above ${STRONG_F1 * 100}% F1` },
  ...(e.field ? [{ value: `${e.field.correct} of ${e.field.photos}`, label: "of my own phone photos it got right" }] : []),
];

const tools = ["PyTorch", "timm", "scikit-learn", "Kaggle GPU", "ONNX Runtime Web", "Next.js", "TypeScript", "Tailwind CSS"];

/** Why the project exists, what it is made with, and how well the model does. */
export function Intro() {
  return (
    <div className="grid gap-5 lg:grid-cols-[1.15fr_1fr]">
      <Reveal className="rounded-[1.5rem] border border-line bg-surface p-6 sm:p-7">
        <h2 className="text-sm font-medium uppercase tracking-[0.2em] text-muted">About the project</h2>
        <div className="mt-5 space-y-4 leading-relaxed">
          <p className="text-muted">
            Clear plastic looks like glass, and paper looks like cardboard, so it is easy to pick the wrong bin.{" "}
            <strong className="font-semibold text-accent">
              This computer vision project trains a model to tell them apart from a single photo.
            </strong>
          </p>
          <p className="text-muted">
            It is an image classifier: it reads the pixels of a photo and scores {metadata.labels.length} categories of waste. I built every step,
            from checking and splitting <strong className="font-semibold text-fg">12,259</strong> photos to training, testing, and running the model
            live on this page.
          </p>
        </div>

        <div className="mt-6 rounded-2xl bg-accent-soft px-5 py-4">
          <p className="text-sm text-muted">Main model</p>
          <p className="mt-0.5 text-2xl font-bold tracking-tight text-accent">{metadata.name}</p>
          <p className="mt-1 text-sm leading-normal text-muted">
            Pretrained on ImageNet, then retrained on photos of waste. Small enough to run in your browser.
          </p>
        </div>

        <h3 id="tools" className="mt-6 text-sm text-muted">
          Tools
        </h3>
        <ul aria-labelledby="tools" className="mt-2 flex flex-wrap gap-2">
          {tools.map((t) => (
            <li key={t} className="rounded-full border border-line px-3 py-1 text-sm">
              {t}
            </li>
          ))}
        </ul>
      </Reveal>

      <Reveal delay={0.08} className="flex flex-col rounded-[1.5rem] bg-navy p-6 text-white sm:p-7">
        <h2 className="text-sm font-medium uppercase tracking-[0.2em] text-white/70">Model results</h2>
        <div className="mt-5 flex flex-1 flex-col justify-between gap-7">
          <dl className="flex flex-col-reverse justify-end gap-3">
            <dt className="max-w-sm text-lg leading-snug text-white/80">
              Accuracy: <strong className="font-semibold text-white">{results.correct}</strong> of{" "}
              <strong className="font-semibold text-white">{results.photos}</strong> photos it had never seen went to the right bin
            </dt>
            <dd className="text-[clamp(4.5rem,20vw,8.5rem)] font-bold leading-[0.9] tracking-[-0.05em] tabular-nums lg:text-[clamp(6rem,11vw,8.5rem)]">
              {results.accuracy}
            </dd>
          </dl>
          <dl className="grid grid-cols-[repeat(auto-fit,minmax(8rem,1fr))] gap-5">
            {stats.map((s) => (
              <div key={s.label} className="flex flex-col-reverse justify-end gap-2 border-t border-white/20 pt-4">
                <dt className="text-sm leading-snug text-white/70">{s.label}</dt>
                <dd className="text-4xl font-bold leading-none tracking-tight tabular-nums sm:text-5xl">{s.value}</dd>
              </div>
            ))}
          </dl>
          <p className="text-sm text-white/70">Measured once, on a test set kept aside until the model was final. It can still be wrong.</p>
        </div>
      </Reveal>
    </div>
  );
}
