import { useState } from "react";
import { data } from "./data";
import { dateAfter, number, rupiah } from "./format";
import { Pointable } from "./Pointable";
import { emptyAfter, orderValue, type Planned } from "./restock";
import { Dot } from "./SalesPanes";
import s from "./stok-pintar.module.css";

const FORECAST_DAYS = 31;
const days = (count: number) => `${count} ${count === 1 ? "day" : "days"}`;

function Slider({ name, value, min, max, onChange }: { name: string; value: number; min: number; max: number; onChange: (days: number) => void }) {
  return (
    <label className="flex-[1_1_200px] text-[15px]">
      <span className="text-muted">{name}</span> <strong>{days(value)}</strong>
      <input type="range" min={min} max={max} value={value} aria-valuetext={days(value)} onChange={(event) => onChange(Number(event.target.value))} />
    </label>
  );
}

function Forecast({ plan }: { plan: Planned[] }) {
  const [day, setDay] = useState(14);
  const date = (after: number) => dateAfter(data.stockDate, after);
  return (
    <div className={s.panel}>
      <h3 className={s.title}>If nothing is ordered</h3>
      <p className="mt-1 text-[17px]">
        By {date(day)},{" "}
        <strong className="text-(--fresh-text)">
          {emptyAfter(plan, day)} of {plan.length} products
        </strong>{" "}
        would be empty
      </p>
      <Pointable
        label="Products empty by date"
        keep
        start={day}
        count={FORECAST_DAYS}
        describe={(i) => `${date(i)}, ${emptyAfter(plan, i)} of ${plan.length} products empty`}
        onPoint={(i) => i !== null && setDay(i)}
        className={`${s.bars} ${s.forecast}`}
      >
        {Array.from({ length: FORECAST_DAYS }, (_, i) => (
          <span key={i} className={`${s.bar} ${i === day ? s.best : ""}`} style={{ height: `${Math.max(2, (emptyAfter(plan, i) / plan.length) * 100)}%` }} />
        ))}
      </Pointable>
      <div aria-hidden className={s.axis}>
        {[0, 15, 30].map((after) => (
          <span key={after}>{date(after)}</span>
        ))}
      </div>
    </div>
  );
}

function OrderList({ needed }: { needed: Planned[] }) {
  const [added, setAdded] = useState<string[]>([]);
  const chosen = needed.filter((product) => added.includes(product.name));
  const all = needed.length > 0 && chosen.length === needed.length;
  const names = needed.map((product) => product.name);
  // Choices for products outside the current category are kept.
  const others = added.filter((name) => !names.includes(name));
  return (
    <div className={s.panel}>
      <div className="flex items-center justify-between gap-3">
        <h3 className={s.title}>Order list</h3>
        <button
          type="button"
          disabled={!needed.length}
          onClick={() => setAdded(all ? others : [...others, ...names])}
          className="min-h-11 px-3 text-sm font-medium text-(--fresh-text)"
        >
          {all ? "Clear order" : "Add all"}
        </button>
      </div>
      <ul className={s.orderList} data-lenis-prevent>
        {needed.map((product) => (
          <li key={product.name}>
            <label>
              <input
                type="checkbox"
                checked={added.includes(product.name)}
                onChange={(event) => setAdded(event.target.checked ? [...added, product.name] : added.filter((name) => name !== product.name))}
              />
              <Dot color={`var(--${product.status})`} />
              <span className="min-w-0 flex-1">{product.name}</span>
              <strong>{number(product.quantity)}</strong>
              <span className="w-14 text-sm text-muted">{product.unit}</span>
            </label>
          </li>
        ))}
        {!needed.length && <li className="py-3 text-muted">Nothing to buy in this category.</li>}
      </ul>
      <p aria-live="polite" className="mt-auto flex justify-between gap-3 border-t border-line pt-3.5">
        <span className="text-muted">
          {chosen.length} of {needed.length} added
        </span>
        <strong>{rupiah(orderValue(chosen))}</strong>
      </p>
    </div>
  );
}

/** What to buy next: the visitor sets the delivery time and how long the stock should last. */
export function Orders({
  plan,
  leadDays,
  coverDays,
  onLeadDays,
  onCoverDays,
}: {
  plan: Planned[];
  leadDays: number;
  coverDays: number;
  onLeadDays: (days: number) => void;
  onCoverDays: (days: number) => void;
}) {
  const needed = plan.filter((product) => product.quantity > 0);
  return (
    <section id="orders" aria-labelledby="orders-title" className={s.board}>
      <svg className={s.hills} viewBox="0 0 1160 560" preserveAspectRatio="xMidYMax slice" aria-hidden>
        <path d="M0 420C190 300 330 250 500 330S860 470 1160 300V560H0z" fill="var(--hill1)" />
        <path d="M0 520C210 470 300 340 470 380 640 420 760 560 1160 450V560H0z" fill="var(--hill2)" />
      </svg>
      <div className="relative">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="orders-title" className="text-3xl font-semibold tracking-tight sm:text-4xl">
            What to buy <span className="font-serif text-[1.12em] font-normal italic text-(--fresh-text)">next</span>
          </h2>
          <div className={s.sliders}>
            <Slider name="Delivery takes" value={leadDays} min={1} max={14} onChange={onLeadDays} />
            <Slider name="Stock should last" value={coverDays} min={7} max={30} onChange={onCoverDays} />
          </div>
        </div>
        <div aria-live="polite" className={s.stats}>
          <p>
            <strong>{needed.length}</strong>of {plan.length} products need an order
          </p>
          <p>
            <strong className="text-(--now)">{emptyAfter(plan, 0)}</strong>already out of stock
          </p>
          <p>
            <strong>{rupiah(orderValue(needed))}</strong>order value at selling price
          </p>
        </div>
        <div className={s.two}>
          <Forecast plan={plan} />
          <OrderList needed={needed} />
        </div>
      </div>
    </section>
  );
}
