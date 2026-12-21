import { Reveal } from "@/components/motion";
import { evaluation as e } from "./classifier/model";
import { percent } from "./classifier/prediction";

const stats = [
  { value: e.macro_f1.toFixed(2), label: "macro-F1, the average score across all ten categories. 1.00 is perfect." },
  { value: percent(e.correct / e.photos), label: `of ${e.photos.toLocaleString("en")} test photos put in the right bin` },
  ...(e.field ? [{ value: `${e.field.correct} of ${e.field.photos}`, label: "of my own phone photos it got right" }] : []),
];

const stack = ["PyTorch", "ONNX Runtime Web", "Next.js"];

/** What the project is and how well the model does. */
export function Intro() {
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <Reveal className="rounded-[1.5rem] border border-line bg-surface p-6 sm:p-7">
        <h2 className="text-sm font-medium uppercase tracking-[0.2em] text-muted">About the project</h2>
        <div className="mt-5 space-y-4 leading-relaxed">
          <p className="text-xl leading-snug tracking-tight">
            Sorting waste starts with knowing what it is. This tool looks at a photo and picks one of ten categories.
          </p>
          <p className="text-muted">
            I compared three networks. ConvNeXt-Tiny scored highest but is too big for a browser. MobileNetV3 runs here, on your own device: nearly
            as accurate as EfficientNet-B0, and faster.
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
        <p className="mt-5 text-white/80">Measured on photos the model never saw.</p>
        <dl className="mt-5 grid gap-5 sm:grid-cols-[repeat(auto-fit,minmax(9rem,1fr))]">
          {stats.map((s) => (
            <div key={s.label} className="flex flex-col-reverse justify-end gap-1 border-t border-white/15 pt-4">
              <dt className="text-sm leading-snug text-white/70">{s.label}</dt>
              <dd className="text-2xl font-semibold tracking-tight tabular-nums">{s.value}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-6 text-sm font-medium">It can be wrong, even when it sounds sure.</p>
      </Reveal>
    </div>
  );
}
