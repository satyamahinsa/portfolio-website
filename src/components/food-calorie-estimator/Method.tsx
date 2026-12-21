import { ChevronDown, Pencil, Scale, Scan, Table2 } from "lucide-react";
import evaluation from "./evaluation.json";

// evaluation.json is written by `python -m src.run 05` in the estimator repo. Don't edit it by hand.
const e = evaluation;
const pct = (v: number) => `${(v * 100).toFixed(1)}%`;
const count = (n: number) => n.toLocaleString("en-US");

const steps = [
  { Icon: Scan, title: "Name the dish", body: `A ConvNeXt-Tiny image classifier picks the closest of ${e.dishes} dishes and keeps its top three guesses.` },
  { Icon: Scale, title: "Assume a typical portion", body: "The dish starts at a usual serving from a published source. The photo isn't used to measure weight." },
  { Icon: Table2, title: "Look up nutrition", body: "Grams are multiplied by a named entry in a food table. The model never guesses calories." },
  { Icon: Pencil, title: "You correct it", body: "Change the dish or its weight. Calories, protein, fat, and carbs update right away." },
];

const A = ({ href, children }: { href: string; children: React.ReactNode }) => (
  <a href={href} target="_blank" rel="noreferrer" className="text-accent underline underline-offset-4">
    {children}
  </a>
);

function Fold({ title, open = false, children }: { title: string; open?: boolean; children: React.ReactNode }) {
  return (
    <details open={open} className="group border-t border-line first:border-t-0">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-5 font-medium sm:px-7 [&::-webkit-details-marker]:hidden">
        {title}
        <ChevronDown className="size-5 shrink-0 text-muted transition-transform group-open:rotate-180" aria-hidden />
      </summary>
      <div className="space-y-4 px-5 pb-7 leading-relaxed text-muted sm:px-7">{children}</div>
    </details>
  );
}

export function Method() {
  return (
    <div className="overflow-hidden rounded-[1.75rem] border border-line bg-surface">
      <Fold title="The four steps" open>
        <ol className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map(({ Icon, title, body }) => (
            <li key={title}>
              <Icon className="size-5 text-accent" aria-hidden />
              <p className="mt-3 font-medium text-fg">{title}</p>
              <p className="mt-1 text-sm">{body}</p>
            </li>
          ))}
        </ol>
      </Fold>

      <Fold title="How accurate it is">
        <p>
          On {count(e.photos)} test photos the model never saw, its first guess was right{" "}
          <strong className="font-medium text-fg">{pct(e.top1)} of the time</strong>, and the right dish was in its top three {pct(e.top3)} of the time.
        </p>
        <p>
          When its confidence is below {Math.round(e.threshold * 100)}%, the dish is marked unsure and you get three guesses to pick from. That happened on{" "}
          {pct(1 - e.sure)} of the test photos. The other photos were named correctly {pct(e.accuracy_sure)} of the time.
        </p>
        <div className="overflow-x-auto md:max-w-xl">
          <table className="w-full text-left text-sm">
            <caption className="mb-2 text-left">The ten hardest dishes, {e.worst[0].photos} test photos each</caption>
            <thead>
              <tr className="border-b border-line text-fg">
                <th scope="col" className="py-2 pr-4 font-medium">Dish</th>
                <th scope="col" className="py-2 text-right font-medium">Named correctly</th>
              </tr>
            </thead>
            <tbody>
              {e.worst.map((c) => (
                <tr key={c.name} className="border-b border-line last:border-b-0">
                  <td className="py-2 pr-4 text-fg">{c.name}</td>
                  <td className="py-2 text-right tabular-nums">{Math.round(c.recall * 100)}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Fold>

      <Fold title="What it mixes up">
        <p>
          Most mistakes are between dishes that look alike on a plate, such as cuts of beef or two kinds of tartare. Here are the pairs it confused
          most often on the test photos.
        </p>
        <div className="overflow-x-auto md:max-w-xl">
          <table className="w-full text-left text-sm">
            <caption className="mb-2 text-left">The ten most common mix-ups, in either direction</caption>
            <thead>
              <tr className="border-b border-line text-fg">
                <th scope="col" className="py-2 pr-4 font-medium">Dishes</th>
                <th scope="col" className="py-2 text-right font-medium">Photos</th>
              </tr>
            </thead>
            <tbody>
              {e.confused.map((c) => (
                <tr key={c.a + c.b} className="border-b border-line last:border-b-0">
                  <td className="py-2 pr-4 text-fg">
                    {c.a} and {c.b.toLowerCase()}
                  </td>
                  <td className="py-2 text-right tabular-nums">{c.photos}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Fold>

      <Fold title="What isn't measured">
        <p>
          <strong className="font-medium text-fg">Portions and calories haven&apos;t been checked against weighed food.</strong> This project has no
          weighed meals, so it makes no claim about calorie accuracy.
        </p>
        <p>
          The calorie range is 0.7 to 1.3 times the chosen portion. That width is a design choice, not a measured error. Cooking oil, sugar, and sauces
          can push the real number outside it. For some dishes the typical portion is a single piece, so check the weight.
        </p>
        <p>
          The model knows only these {e.dishes} dishes and always picks one, even for a photo of something else. It names one dish per photo, so on a plate
          with several dishes only that one is counted. Drinks aren&apos;t on the list.
        </p>
      </Fold>

      <Fold title="Data sources and licenses">
        <ul className="list-disc space-y-3 pl-5">
          <li>
            Photos for training and testing: <A href="https://data.vision.ee.ethz.ch/cvl/datasets_extra/food-101/">Food-101</A> by Bossard, Guillaumin,
            and Van Gool (ECCV 2014). The photos come from Foodspotting and are limited to scientific fair use, so none of them appear on this page.
          </li>
          <li>
            Nutrition and portions for most dishes: <A href="https://fdc.nal.usda.gov/">USDA FoodData Central</A>, Food and Nutrient Database for Dietary
            Studies, public domain.
          </li>
          <li>
            Dishes missing there: <A href="https://ciqual.anses.fr/">ANSES-CIQUAL 2020</A>,{" "}
            <A href="https://www.canada.ca/en/health-canada/services/food-nutrition/healthy-eating/nutrient-data/table-12-mixed-dishes-nutrient-value-some-common-foods-2008.html">
              Health Canada
            </A>
            , and <A href="https://www.mext.go.jp/a_menu/syokuhinseibun/mext_01110.html">Japan&apos;s MEXT food composition table</A>. Each dish links to its
            entry under Details.
          </li>
          <li>
            Model: ConvNeXt-Tiny from <A href="https://github.com/pytorch/vision">torchvision</A>, pretrained on ImageNet and trained further on Food-101.
          </li>
        </ul>
      </Fold>

      <Fold title="Your photo and privacy">
        <p>
          Your browser shrinks the photo and removes its metadata, including location. The photo then goes to one place, the estimator&apos;s own server,
          which processes it in memory and discards it. Nothing is written to disk, logged, or kept in your browser. Reloading this page clears
          everything.
        </p>
      </Fold>
    </div>
  );
}
