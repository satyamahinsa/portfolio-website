import { ChevronDown, Pencil, Scale, Scan, Table2 } from "lucide-react";
import { evaluation as e, modelSize, results } from "./results";

const hardest = e.worst.map((w) => ({ ...w, confused_with: e.per_class.find((c) => c.class_id === w.name.toLowerCase().replaceAll(" ", "_"))?.confused_with ?? "Nothing" }));

const steps = [
  { Icon: Scan, title: "Name the dish", body: `A ConvNeXt-Tiny image classifier, running in your browser, picks the closest of ${e.dishes} dishes and keeps its top three guesses.` },
  { Icon: Scale, title: "Assume a typical portion", body: "The dish starts at a usual serving from a published source. The photo isn't used to measure weight." },
  { Icon: Table2, title: "Look up nutrition", body: "Grams are multiplied by a named entry in a food table. The model never guesses calories." },
  { Icon: Pencil, title: "You correct it", body: "Change the dish or its weight. Calories, protein, fat, and carbs update right away." },
];

const A = ({ href, children }: { href: string; children: React.ReactNode }) => (
  <a href={href} target="_blank" rel="noreferrer" className="text-accent underline underline-offset-4">
    {children}
  </a>
);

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

export function Method() {
  return (
    <div className="overflow-hidden rounded-[1.75rem] border border-line bg-surface">
      <Fold name="The four steps" open>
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

      <Fold name="How accurate it is">
        <p>
          On <Figure>{results.photos}</Figure> photos the model never saw, its first guess was right for <Figure>{results.accuracy}</Figure>. The right
          dish was in its top three for <Figure>{results.topThree}</Figure>.
        </p>
        <p>
          When its confidence is below {Math.round(e.threshold * 100)}%, the dish is marked unsure and you get three guesses to pick from. That
          happened on <Figure>{results.unsure}</Figure> of the test photos. Of the others, <Figure>{results.whenSure}</Figure> were named right.
        </p>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm tabular-nums">
            <caption className="mb-2 text-left">The ten hardest dishes, hardest first</caption>
            <thead>
              <tr className="border-b border-line text-fg">
                {["Dish", "Named right", "Photos", "Mixed up most with"].map((name, i) => (
                  <th key={name} scope="col" className={`py-2 font-medium ${i ? "pl-4 text-right" : ""}`}>
                    {name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {hardest.map((c) => (
                <tr key={c.name} className="border-b border-line last:border-b-0">
                  <th scope="row" className="py-2 font-normal text-fg">
                    {c.name}
                  </th>
                  <td className="py-2 pl-4 text-right font-bold text-fg">{Math.round(c.recall * 100)}%</td>
                  <td className="py-2 pl-4 text-right">{c.photos}</td>
                  <td className="py-2 pl-4 text-right">{c.confused_with}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Fold>

      <Fold name="What it mixes up">
        <ul className="list-disc space-y-2 pl-5">
          {e.confused.slice(0, 3).map((c) => (
            <li key={c.a + c.b}>
              {c.a} and {c.b.toLowerCase()}, in either direction: <Figure>{c.photos}</Figure> photos.
            </li>
          ))}
        </ul>
        <p>
          Most mistakes are between dishes that look alike on a plate, such as cuts of beef. It names one dish per photo, so on a plate with several
          dishes only that one is counted. For a dish outside the {e.dishes}, it still picks the closest one.
        </p>
      </Fold>

      <Fold name="What isn't measured">
        <p>
          <strong className="font-medium text-fg">Portions and calories haven&apos;t been checked against weighed food.</strong> This project has no
          weighed meals, so it makes no claim about calorie accuracy.
        </p>
        <p>
          The calorie range is 0.7 to 1.3 times the chosen portion. That width is a design choice, not a measured error. Cooking oil, sugar, and sauces
          can push the real number outside it. For some dishes the typical portion is a single piece, so check the weight.
        </p>
        <p>Drinks aren&apos;t on the list, and how it handles photos of other food hasn&apos;t been measured.</p>
      </Fold>

      <Fold name="Data and licenses">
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
            , and <A href="https://www.mext.go.jp/a_menu/syokuhinseibun/mext_01110.html">Japan&apos;s MEXT food composition table</A>. Your result links to the
            entry it uses.
          </li>
          <li>
            Model: ConvNeXt-Tiny from <A href="https://github.com/pytorch/vision">torchvision</A>, pretrained on ImageNet, trained further on
            Food-101, and stored in 4 bits to keep the download small.
          </li>
        </ul>
      </Fold>

      <Fold name="Your photo and privacy">
        <p>
          The model runs in your browser, so the photo never leaves your device. It isn&apos;t uploaded, saved, or logged, and reloading this page
          clears everything. The only thing that is downloaded is the model itself ({modelSize}), with your first photo.
        </p>
      </Fold>
    </div>
  );
}
