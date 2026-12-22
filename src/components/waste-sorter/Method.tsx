import { ChevronDown, CircleQuestionMark, Crop, ListFilter } from "lucide-react";
import { title } from "./bins";
import { evaluation, headline, metadata } from "./classifier/model";
import { percent } from "./classifier/prediction";
import type { Evaluation } from "./classifier/types";

const steps = [
  { Icon: Crop, name: "Crop the photo", body: `The middle of the photo becomes a ${metadata.input_size}-pixel square.` },
  { Icon: ListFilter, name: "Score ten categories", body: "The network gives each category a score." },
  { Icon: CircleQuestionMark, name: "Check the winner", body: "A weak winner goes to Unsure, not to a guess." },
];

/** A result of this project inside a sentence. */
function Figure({ children }: { children: React.ReactNode }) {
  return <strong className="font-bold text-fg tabular-nums">{children}</strong>;
}

function Fold({ name, open = false, children }: { name: string; open?: boolean; children: React.ReactNode }) {
  return (
    <details open={open} className="group border-t border-line first:border-t-0">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-5 font-medium sm:px-7 [&::-webkit-details-marker]:hidden">
        {name}
        <ChevronDown className="size-5 shrink-0 text-muted transition-transform group-open:rotate-180" aria-hidden />
      </summary>
      <div className="space-y-4 px-5 pb-7 leading-relaxed text-muted sm:px-7">{children}</div>
    </details>
  );
}

export function Method({ e = evaluation }: { e?: Evaluation }) {
  const results = headline(e);
  const mixups = e.per_class.filter((c) => c.confused_with).sort((a, b) => b.confused_photos / b.photos - a.confused_photos / a.photos);
  return (
    <div className="overflow-hidden rounded-[1.75rem] border border-line bg-surface">
      <Fold name="The three steps" open>
        <ol className="grid gap-6 sm:grid-cols-3">
          {steps.map(({ Icon, name, body }) => (
            <li key={name}>
              <Icon className="size-5 text-accent" aria-hidden />
              <p className="mt-3 font-medium text-fg">{name}</p>
              <p className="mt-1 text-sm">{body}</p>
            </li>
          ))}
        </ol>
      </Fold>

      <Fold name="How accurate it is">
        <p>
          On <Figure>{results.photos}</Figure> photos the model never saw, it picked the right bin for <Figure>{results.accuracy}</Figure>.
          {e.field && (
            <>
              {" "}
              On <Figure>{e.field.photos}</Figure> photos from my own phone, it got <Figure>{e.field.correct}</Figure> right.
            </>
          )}
        </p>
        <p>
          Precision is how often it is right when it names a category. Recall is how many photos of that category it finds. F1 combines the two.
        </p>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm tabular-nums">
            <caption className="mb-2 text-left">Each category, best first</caption>
            <thead>
              <tr className="border-b border-line text-fg">
                {["Category", "Precision", "Recall", "F1", "Photos"].map((name, i) => (
                  <th key={name} scope="col" className={`py-2 font-medium ${i ? "pl-4 text-right" : ""}`}>
                    {name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[...e.per_class]
                .sort((a, b) => b.f1 - a.f1)
                .map((c) => (
                  <tr key={c.label} className="border-b border-line last:border-b-0">
                    <th scope="row" className="py-2 font-normal text-fg">
                      {title(c.label)}
                    </th>
                    <td className="py-2 pl-4 text-right">{percent(c.precision)}</td>
                    <td className="py-2 pl-4 text-right">{percent(c.recall)}</td>
                    <td className="py-2 pl-4 text-right font-bold text-fg">{c.f1.toFixed(2)}</td>
                    <td className="py-2 pl-4 text-right">{c.photos}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </Fold>

      <Fold name="What it mixes up">
        {mixups.length > 0 && (
          <ul className="list-disc space-y-2 pl-5">
            {mixups.slice(0, 3).map((c) => (
              <li key={c.label}>
                {title(c.label)} taken for {c.confused_with}: <Figure>{c.confused_photos}</Figure> of <Figure>{c.photos}</Figure> photos.
              </li>
            ))}
          </ul>
        )}
        <p>
          It names one thing per photo. With several items in view, or something outside the ten categories, it can still give a confident wrong
          answer.
        </p>
      </Fold>

      <Fold name="Data and license">
        <p>
          <a
            href="https://www.kaggle.com/datasets/sumn2u/garbage-classification-v2"
            target="_blank"
            rel="noreferrer"
            className="text-accent underline underline-offset-4"
          >
            Garbage Dataset
          </a>{" "}
          by Suman Kunwar on Kaggle, MIT license: 12,259 photos in ten categories. Recycling rules differ from place to place, so this isn&apos;t
          disposal advice.
        </p>
      </Fold>

      <Fold name="Your photos and privacy">
        <p>Photos stay in your browser. The model comes to you, so your photos are never uploaded. Reloading this page clears everything.</p>
      </Fold>
    </div>
  );
}
