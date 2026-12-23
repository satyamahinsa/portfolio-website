import { ChevronDown, ScanText, ScanSearch, Sparkles, Stamp } from "lucide-react";
import { metadata, posterDownload } from "./reader/model";
import { original, results } from "./results";

const steps = [
  { Icon: ScanSearch, title: "Find the text", body: "CRAFT, the detector inside EasyOCR, marks where there are letters and joins them into lines." },
  { Icon: ScanText, title: "Read it", body: "EasyOCR's reader turns every line into characters. Hard lines are read a second time with more contrast." },
  { Icon: Sparkles, title: "Clean it up", body: "Links, symbols, and stray numbers are removed. A word list fixes common misreadings, such as “sloi” for “slot”." },
  { Icon: Stamp, title: "Classify it", body: "XLM-RoBERTa reads the cleaned text as a whole and gives the chance that it comes from a gambling ad." },
];

const measures = [
  { name: "Accuracy", value: results.accuracy, meaning: "posters with the right answer" },
  { name: "Recall", value: results.caught, meaning: "gambling ads that were caught" },
  { name: "Precision", value: results.precision, meaning: "gambling answers that were right" },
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
          The {results.posters} test posters were never used to train or tune the model. Half of them are gambling ads.
        </p>
        <dl className="grid gap-4 sm:grid-cols-3">
          {measures.map((m) => (
            <div key={m.name} className="border-t border-line pt-3">
              <dt className="text-sm">
                {m.name}: {m.meaning}
              </dt>
              <dd className="mt-1 text-3xl font-bold tracking-tight text-fg tabular-nums">{m.value}</dd>
            </div>
          ))}
        </dl>
        <p>
          The original model in the desktop app got <Figure>{original.accuracy}</Figure> ({original.correct} of {results.posters}). To fit in a browser, the
          version here has smaller weights and looks for text in a picture of at most {metadata.canvas} pixels. It got <Figure>{results.accuracy}</Figure> (
          {results.correct} of {results.posters}).
        </p>
      </Fold>

      <Fold name="Where it fails">
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong className="font-medium text-fg">Unreadable text.</strong> When the reader returns nonsense, the model leans towards gambling instead of
            saying it doesn&apos;t know.
          </li>
          <li>
            <strong className="font-medium text-fg">Promos that sound alike.</strong> Words such as “bonus” and “cashback” appear on harmless posters too.
            It called {results.falseAlarms} harmless test posters gambling.
          </li>
          <li>
            <strong className="font-medium text-fg">Pictures without words.</strong> It never looks at the picture itself, so a slot machine without text
            means nothing to it.
          </li>
          <li>
            <strong className="font-medium text-fg">Other languages.</strong> It learned from posters in Indonesian and English. Others haven&apos;t been
            measured.
          </li>
        </ul>
      </Fold>

      <Fold name="Data, code, and licenses">
        <ul className="list-disc space-y-3 pl-5">
          <li>
            The 5,000 posters come from public websites and Instagram. None of them appear here, because they show real brands. The poster at the top of
            this page was drawn for it.
          </li>
          <li>
            Text detection and reading: <A href="https://github.com/JaidedAI/EasyOCR">EasyOCR</A> (Apache 2.0), with the{" "}
            <A href="https://github.com/clovaai/CRAFT-pytorch">CRAFT</A> detector (MIT).
          </li>
          <li>
            Text model: <A href="https://huggingface.co/FacebookAI/xlm-roberta-base">XLM-RoBERTa base</A> (MIT), trained further on the poster texts.
          </li>
          <li>
            More in the <A href="https://ieeexplore.ieee.org/abstract/document/11620806">paper</A> and the{" "}
            <A href="https://github.com/satyamahinsa/online-gambling-poster-classification">code of the desktop app</A>.
          </li>
        </ul>
      </Fold>

      <Fold name="Your poster and privacy">
        <p>
          The models run in your browser, so your poster never leaves your device. It isn&apos;t uploaded, saved, or logged, and reloading
          this page clears everything. Only the models are downloaded ({posterDownload}), the first time you check a poster.
        </p>
        <p>
          Finding the text is the slow part. Browsers that let pages use the graphics card, such as Chrome and Edge, are several times faster at it. On an
          older phone it may take long or run out of memory.
        </p>
      </Fold>
    </div>
  );
}
