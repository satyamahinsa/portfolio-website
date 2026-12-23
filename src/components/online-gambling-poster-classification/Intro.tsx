import { Reveal } from "@/components/motion";
import { original, results } from "./results";

const tools = ["PyTorch", "Transformers", "EasyOCR", "Optuna", "ONNX Runtime Web", "Next.js", "TypeScript", "Tailwind CSS"];

const stats = [
  { value: results.caught, label: "of the gambling ads were caught" },
  { value: results.precision, label: "of its gambling answers were right" },
];

/** Why the project exists, what it is made with, and how well the model does. */
export function Intro() {
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <Reveal className="rounded-[1.5rem] border border-line bg-surface p-6 sm:p-7">
        <h2 className="text-sm font-medium uppercase tracking-[0.2em] text-muted">About the project</h2>
        <div className="mt-5 space-y-4 leading-relaxed text-muted">
          <p>
            Online gambling has grown into a large ecosystem in Indonesia. In 2024, the country&apos;s financial intelligence unit (PPATK) counted{" "}
            <strong className="font-semibold text-fg">16.3 million</strong> players and <strong className="font-semibold text-fg">Rp359.8 trillion</strong>{" "}
            in turnover.
          </p>
          <p>
            Its ads are hard to avoid: <strong className="font-semibold text-fg">82%</strong> of Indonesian internet users have seen them, mostly on social
            media (Populix, 2024). Many are posters that mix text with pictures and look like harmless games, so conventional filters struggle to
            detect them.
          </p>
          <p>
            <strong className="font-semibold text-accent">
              This project reads the text on a poster and looks at what it means, to help stop these ads from spreading.
            </strong>{" "}
            It covers posters in Indonesian and English from websites and Instagram.
          </p>
        </div>
        <div className="mt-6 rounded-2xl bg-accent-soft px-5 py-4">
          <p className="text-sm text-muted">Main model</p>
          <p className="mt-0.5 text-2xl font-bold tracking-tight text-accent">XLM-RoBERTa</p>
          <p className="mt-1 text-sm leading-normal text-muted">
            Pretrained on text in 100 languages, then trained further on the text of 4,000 posters and tuned with Optuna. Its weights are stored in 4 bits
            here, so it can run on your device.
          </p>
        </div>
      </Reveal>

      <div className="flex flex-col gap-5">
        <Reveal delay={0.08} className="flex flex-1 flex-col rounded-[1.5rem] bg-navy p-6 text-white sm:p-7">
          <h2 className="text-sm font-medium uppercase tracking-[0.2em] text-white/70">Model results</h2>
          <div className="mt-5 flex flex-1 flex-col justify-between gap-6">
            <dl className="flex flex-col-reverse justify-end gap-3">
              <dt className="max-w-sm text-lg leading-snug text-white/80">
                Accuracy: <strong className="font-semibold text-white">{results.correct}</strong> of{" "}
                <strong className="font-semibold text-white">{results.posters}</strong> posters it had never seen got the right answer
              </dt>
              <dd className="text-[clamp(4.5rem,20vw,8.5rem)] font-bold leading-[0.9] tracking-[-0.05em] tabular-nums lg:text-[clamp(5.5rem,9vw,7.25rem)]">
                {results.accuracy}
              </dd>
            </dl>
            <dl className="grid grid-cols-2 gap-5">
              {stats.map((s) => (
                <div key={s.label} className="flex flex-col-reverse justify-end gap-2 border-t border-white/20 pt-4">
                  <dt className="text-sm leading-snug text-white/70">{s.label}</dt>
                  <dd className="text-4xl font-bold leading-none tracking-tight tabular-nums">{s.value}</dd>
                </div>
              ))}
            </dl>
            <p className="text-sm text-white/70">
              These are the numbers of the smaller version on this page. The original model scored {original.accuracy} on the same posters.
            </p>
          </div>
        </Reveal>
        <Reveal delay={0.12} className="rounded-[1.5rem] border border-line bg-surface p-6 sm:p-7">
          <h2 id="tools" className="text-sm font-medium uppercase tracking-[0.2em] text-muted">
            Tools
          </h2>
          <ul aria-labelledby="tools" className="mt-4 flex flex-wrap gap-2">
            {tools.map((t) => (
              <li key={t} className="rounded-full border border-line px-3 py-1 text-sm">
                {t}
              </li>
            ))}
          </ul>
        </Reveal>
      </div>
    </div>
  );
}
