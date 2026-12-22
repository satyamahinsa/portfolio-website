import { Reveal } from "@/components/motion";
import { count, evaluation as e, exact, results } from "./results";

const other = e.compared.find((m) => m.model !== e.model)!;
const own = e.compared.find((m) => m.model === e.model)!;

const stats = [
  { value: results.topThree, label: "have the right dish in the top three guesses" },
  { value: results.whenSure, label: "right when the model says it is sure" },
  { value: results.unsure, label: "marked unsure, so you pick from three guesses" },
];

const tools = ["PyTorch", "torchvision", "Kaggle GPU", "ONNX Runtime Web", "Next.js", "TypeScript", "Tailwind CSS"];

/** Why the project exists, what it is made with, and how well the model does. */
export function Intro() {
  return (
    <div className="grid gap-5 lg:grid-cols-[1.15fr_1fr]">
      <Reveal className="rounded-[1.5rem] border border-line bg-surface p-6 sm:p-7">
        <h2 className="text-sm font-medium uppercase tracking-[0.2em] text-muted">About the project</h2>
        <div className="mt-5 space-y-4 leading-relaxed">
          <p className="text-muted">
            A plate of food doesn&apos;t come with a label, and searching a calorie table only works if you know what the dish is called.{" "}
            <strong className="font-semibold text-accent">
              This project starts from a photo instead: a model names the dish, and a food table supplies the numbers.
            </strong>
          </p>
          <p className="text-muted">
            The model learned to tell apart {e.dishes} dishes, from pho to pizza. Behind it are{" "}
            <strong className="font-semibold text-fg">101,000</strong> photos that I checked for duplicates, split, and used to train and test two
            models.
          </p>
          <p className="text-muted">
            Calories, protein, fat, and carbs are never guessed by the model. They come from published food tables and a typical portion, which you can
            adjust to match your plate.
          </p>
        </div>

        <div className="mt-6 rounded-2xl bg-accent-soft px-5 py-4">
          <p className="text-sm text-muted">Main model</p>
          <p className="mt-0.5 text-2xl font-bold tracking-tight text-accent">{e.model}</p>
          <p className="mt-1 text-sm leading-normal text-muted">
            Pretrained on ImageNet, then retrained on {count(e.train_photos)} food photos. It scored {exact(own.top1)} on the validation
            photos, against {exact(other.top1)} for {other.model}. Its weights are stored in 4 bits, so it is small enough to run in your browser.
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
              <strong className="font-semibold text-white">{results.photos}</strong> photos it had never seen got the right name
            </dt>
            <dd className="text-[clamp(4.5rem,20vw,8.5rem)] font-bold leading-[0.9] tracking-[-0.05em] tabular-nums lg:text-[clamp(6rem,11vw,8.5rem)]">
              {results.accuracy}
            </dd>
          </dl>
          <dl className="grid grid-cols-[repeat(auto-fit,minmax(8rem,1fr))] gap-5">
            {stats.map((s) => (
              <div key={s.label} className="flex flex-col-reverse justify-end gap-2 border-t border-white/20 pt-4">
                <dt className="text-sm leading-snug text-white/70">{s.label}</dt>
                <dd className="text-4xl font-bold leading-none tracking-tight tabular-nums">{s.value}</dd>
              </div>
            ))}
          </dl>
          <div className="space-y-2 text-sm">
            <p className="text-white/70">Measured on test photos that were never used to train or tune the model.</p>
            <p className="font-medium">Portions and calories haven&apos;t been checked against weighed food, so treat them as rough estimates.</p>
          </div>
        </div>
      </Reveal>
    </div>
  );
}
