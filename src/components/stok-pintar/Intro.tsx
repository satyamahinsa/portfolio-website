import { Reveal } from "@/components/motion";
import { data } from "./data";
import { number, percent } from "./format";

const { stockCount, repeatOrders, unsoldStock, emptyDays, regularProducts } = data.findings;

const findings = [
  { value: percent(repeatOrders.part, repeatOrders.total), label: "of repeat purchases ordered the exact same quantity" },
  { value: number(unsoldStock.part), label: `of ${number(unsoldStock.total)} stocked products had no sale in 90 days` },
  {
    value: percent(emptyDays.part, emptyDays.total, 2),
    label: `of days in 2025 ended with no stock, across ${regularProducts} products sold every month`,
  },
];

const tools = ["MySQL", "Python", "Next.js", "TypeScript", "Tailwind CSS"];

const rules = [
  { name: "Order quantity", is: "Daily sales × Days to cover − Stock" },
  {
    name: "Daily sales",
    is: (
      <span className="inline-grid text-center align-middle">
        <span className="border-b border-current px-1.5 pb-0.5">Units sold in the last 28 days</span>
        <span className="sr-only">divided by</span>
        <span className="pt-0.5">28</span>
      </span>
    ),
  },
  { name: "Days to cover", is: "Delivery days + Days the stock should last" },
];

/** The order rule as three equations, lined up on the equals sign. On phones each name sits above its equation. */
function OrderRule() {
  return (
    <div className="mt-6 rounded-2xl bg-(--fresh-soft) px-5 py-4">
      <h3 className="text-sm text-muted">Order rule</h3>
      <div className="mt-3 grid gap-y-4 [font-family:'Cambria_Math',Cambria,Georgia,serif] text-[17px] leading-snug sm:grid-cols-[auto_1fr] sm:gap-x-2.5 sm:gap-y-3">
        {rules.map(({ name, is }) => (
          <p key={name} className="sm:contents">
            <span className="block text-(--fresh-text) sm:self-center sm:text-right">{name}</span>
            <span className="mt-1 flex items-center gap-2.5 sm:mt-0">
              <span>=</span>
              <span>{is}</span>
            </span>
          </p>
        ))}
      </div>
    </div>
  );
}

/** Why the project exists, how an order is worked out, and what the records show. */
export function Intro() {
  return (
    <div className="grid gap-5 lg:grid-cols-[1.15fr_1fr]">
      <Reveal className="rounded-[1.5rem] border border-line bg-surface p-6 sm:p-7">
        <h2 className="text-sm font-medium uppercase tracking-[0.2em] text-muted">About the project</h2>
        <div className="mt-5 space-y-4 leading-relaxed text-muted">
          <p>
            Small shops often restock by habit.{" "}
            <strong className="font-semibold text-(--fresh-text)">
              StokPintar starts from the sales and stock records instead, and turns them into a list of what to buy, how much, and when.
            </strong>
          </p>
          <p>
            It is built on real records from a retail pharmacy in Central Java, covering 2023 to 2025. Sales here cover its three main categories.
            Stock and orders use 12 sample products.
          </p>
        </div>

        <OrderRule />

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
        <h2 className="text-sm font-medium uppercase tracking-[0.2em] text-white/70">What the data shows</h2>
        <div className="mt-5 flex flex-1 flex-col justify-between gap-7">
          <dl className="flex flex-col-reverse justify-end gap-3">
            <dt className="max-w-sm text-lg leading-snug text-white/80">of stock records were corrected in the 14 August 2025 stock count</dt>
            <dd className="text-[clamp(4.5rem,20vw,8.5rem)] font-bold leading-[0.9] tracking-[-0.05em] tabular-nums lg:text-[clamp(6rem,10vw,7.5rem)]">
              {percent(stockCount.part, stockCount.total)}
            </dd>
          </dl>
          <dl className="grid grid-cols-[repeat(auto-fit,minmax(8rem,1fr))] gap-5">
            {findings.map((f) => (
              <div key={f.label} className="flex flex-col-reverse justify-end gap-2 border-t border-white/20 pt-4">
                <dt className="text-sm leading-snug text-white/70">{f.label}</dt>
                <dd className="text-4xl font-bold leading-none tracking-tight tabular-nums">{f.value}</dd>
              </div>
            ))}
          </dl>
          <p className="text-sm font-medium">These are findings from the data. The effect of using the dashboard has not been tested.</p>
        </div>
      </Reveal>
    </div>
  );
}
