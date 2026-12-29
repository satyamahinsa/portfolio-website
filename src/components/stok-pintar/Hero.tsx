import { Reveal, SplitText } from "@/components/motion";
import { projects } from "@/content/profile";
import { Bottle } from "./Bottle";
import type { Planned } from "./restock";

const project = projects.find((p) => p.slug === "stok-pintar")!;

const facts = [
  { value: "627K", label: "sales records from one pharmacy" },
  { value: "776K", label: "stock records, from purchases to stock counts" },
  { value: "3", label: "years of real data, 2023 to 2025" },
];
const statuses = [
  { status: "now", name: "Buy now" },
  { status: "soon", name: "Buy soon" },
  { status: "hold", name: "Hold off" },
];

/** The bottle, and today's short answer. It follows the delivery time set in the dashboard. */
function Picture({ plan }: { plan: Planned[] }) {
  return (
    <div className="flex flex-[1_1_18rem] flex-col items-center gap-5 xl:flex-row xl:justify-center xl:gap-7">
      <Bottle className="w-44 shrink-0 sm:w-52" />
      <div className="w-full max-w-64 min-w-0 xl:w-64">
        <p className="text-[13px] text-muted">The stock says</p>
        <p className="text-2xl font-semibold tracking-tight">
          {plan.filter((product) => product.quantity > 0).length} of {plan.length} need an order
        </p>
        <ul className="mt-3 text-sm">
          {statuses.map(({ status, name }) => {
            const count = plan.filter((product) => product.status === status).length;
            return (
              <li key={status} className="grid grid-cols-[4.5rem_1fr_1.5rem] items-center gap-3 py-2">
                <span>{name}</span>
                <span aria-hidden className="h-2 overflow-hidden rounded-full bg-surface-2">
                  <span
                    className="block h-full rounded-full transition-[width]"
                    style={{ width: `${(count / plan.length) * 100}%`, background: `var(--${status})` }}
                  />
                </span>
                <strong className="text-right font-semibold tabular-nums">{count}</strong>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

/** The short story: what it does, what it is built on, and where to start. */
export function Hero({ plan }: { plan: Planned[] }) {
  return (
    <div className="mt-8 flex flex-wrap items-center gap-x-14 gap-y-8">
      <div className="min-w-0 flex-[1_1_30rem]">
        {/* The same label as on the other project pages. */}
        <Reveal>
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs text-muted">
            <span className="rounded-full bg-(--fresh-soft) px-2.5 py-1 text-(--fresh-text)">{project.group}</span>
            <span>{project.category}</span>
            <span aria-hidden>·</span>
            <span>{project.year}</span>
          </p>
        </Reveal>
        <h1 className="mt-5 text-[clamp(2.25rem,6vw,4rem)] font-semibold leading-[1.05] tracking-[-0.035em]">
          <SplitText text="What should we buy today?" />
          <br />
          <span className="font-serif font-normal italic text-(--fresh-text)">
            <SplitText text="answered by the data" delay={0.15} />
          </span>
        </h1>
        <Reveal delay={0.2}>
          <p className="mt-5 max-w-lg text-lg leading-relaxed text-muted">
            StokPintar turns a pharmacy&apos;s sales and stock records into a daily buying list. Change the delivery time, and the list updates.
          </p>
          <p className="mt-7 border-t border-line pt-5 text-sm font-semibold">What this project is built on</p>
          <dl className="mt-3 grid max-w-xl grid-cols-3 gap-4 sm:gap-6">
            {facts.map((f) => (
              <div key={f.label} className="flex flex-col-reverse justify-end gap-1.5">
                <dt className="text-[13px] leading-snug text-muted sm:text-sm">{f.label}</dt>
                <dd className="text-[clamp(1.5rem,7vw,2.75rem)] font-bold leading-none tracking-tight text-(--fresh-text) tabular-nums">{f.value}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3">
            <a
              href="#dashboard"
              className="inline-flex min-h-12 items-center rounded-full bg-(--fresh) px-6 text-[15px] font-medium text-(--fresh-ink) transition-transform hover:scale-[1.03]"
            >
              Open the dashboard
            </a>
            <a href="#method" className="inline-flex min-h-11 items-center text-[15px] text-(--fresh-text) underline underline-offset-4">
              See how it works
            </a>
          </div>
        </Reveal>
      </div>
      <Picture plan={plan} />
    </div>
  );
}
