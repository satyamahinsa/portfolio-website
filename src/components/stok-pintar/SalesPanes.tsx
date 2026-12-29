import { useState } from "react";
import type { Choice } from "./data";
import { months, number, percent, rupiah, weekdays } from "./format";
import { Pointable } from "./Pointable";
import { roundUp, sum, type Summary } from "./sales";
import s from "./stok-pintar.module.css";

const FIRST_HOUR = 7;
const colors: Record<Choice, string> = { All: "var(--fg)", Patent: "var(--fresh)", OTC: "var(--accent)", Generic: "var(--soon)" };

const monthBefore = (month: number) => (month ? months[month - 1] : "Dec 2024");

export function Dot({ color }: { color?: string }) {
  return <span className={s.dot} style={{ background: color }} />;
}

function Change({ value, month }: { value: number; month: number }) {
  return (
    <p className={s.compare}>
      <span className={value >= 0 ? s.up : s.down}>
        {value >= 0 ? "+" : "−"}
        {number(Math.abs(value), 1)}%
      </span>{" "}
      from {monthBefore(month)}
    </p>
  );
}

/** Sales, invoices, and the share of each category. */
export function Totals({ summary, month }: { summary: Summary; month: number }) {
  const total = sum(summary.mix.map((part) => part.sales));
  return (
    <div className={s.pane}>
      <h3 className="text-muted">Sales</h3>
      <p className={s.bigNumber}>{rupiah(summary.sales)}</p>
      <Change value={summary.salesChange} month={month} />
      <div className={s.pair}>
        <div>
          <p className="text-sm text-muted">Invoices</p>
          <p className={s.number}>{number(summary.invoices)}</p>
          <Change value={summary.invoicesChange} month={month} />
        </div>
        <div>
          <p className="text-sm text-muted">Average invoice</p>
          <p className={s.number}>{rupiah(summary.average)}</p>
          <Change value={summary.averageChange} month={month} />
        </div>
      </div>
      <div className="mt-auto">
        <div aria-hidden className={s.mixBar}>
          {summary.mix.map((part) => (
            <span key={part.name} style={{ background: colors[part.name], width: `${(part.sales / total) * 100}%` }} />
          ))}
        </div>
        {summary.mix.map((part) => (
          <p key={part.name} className={s.mixRow}>
            <Dot color={colors[part.name]} />
            <span className="flex-1">{part.name}</span>
            <strong>{rupiah(part.sales)}</strong>
            <span className="w-12 text-right text-muted">{percent(part.sales, total)}</span>
          </p>
        ))}
      </div>
    </div>
  );
}

/** Sales per day against the month before, on a 1000 by 260 grid with 10 units free at the top. */
export function DailyChart({ summary, category, month }: { summary: Summary; category: Choice; month: number }) {
  const [day, setDay] = useState<number | null>(null);
  const { days, before } = summary;
  // Compare the same day numbers. A shorter previous month simply ends earlier.
  const comparable = before.slice(0, days.length);
  const top = roundUp(Math.max(...days, ...comparable));
  const x = (i: number) => (i / (days.length - 1)) * 1000;
  const y = (value: number) => 260 - (value / top) * 250;
  const points = (values: number[]) => values.map((value, i) => `${x(i).toFixed(1)},${y(value).toFixed(1)}`).join(" ");
  const color = colors[category];

  return (
    <div className={s.pane}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className={s.title}>Daily sales</h3>
        <div className={s.legend}>
          <span>
            <Dot color={color} />
            {category === "All" ? "All products" : category}
          </span>
          <span className="text-muted">
            <Dot />
            {monthBefore(month)}
          </span>
        </div>
      </div>
      <div className={s.chartArea}>
        <div aria-hidden className={s.axisY}>
          {[top, top / 2, 0].map((value) => (
            <span key={value}>{value ? `${number(value / 1e6, 1).replace(".0", "")}M` : "0"}</span>
          ))}
        </div>
        <div className="min-w-0 flex-1">
          <Pointable
            label="Daily sales"
            edge
            count={days.length}
            describe={(i) => `${i + 1} ${months[month]}, ${rupiah(days[i])}`}
            onPoint={setDay}
            className={s.chart}
          >
            <svg viewBox="0 0 1000 260" preserveAspectRatio="none" aria-hidden>
              <path d="M0 10H1000M0 135H1000M0 260H1000" stroke="var(--line)" strokeDasharray="4 5" />
              <polygon points={`0,260 ${points(days)} 1000,260`} fill={color} fillOpacity=".12" />
              <polyline points={points(comparable)} stroke="var(--hold)" strokeWidth="1.5" />
              <polyline points={points(days)} stroke={color} strokeWidth="2.4" strokeLinejoin="round" />
            </svg>
            {day !== null && (
              <>
                <span className={s.guide} style={{ left: `${x(day) / 10}%` }} />
                <span className={s.marker} style={{ left: `${x(day) / 10}%`, top: `${(y(days[day]) / 260) * 100}%`, background: color }} />
                <div
                  className={s.tip}
                  style={{ top: 8, left: `${x(day) / 10}%`, transform: `translateX(${day > days.length / 2 ? "calc(-100% - 14px)" : "14px"})` }}
                >
                  <strong>
                    {day + 1} {months[month]}
                  </strong>
                  <p>
                    <strong>{months[month]}</strong>
                    <strong>{rupiah(days[day])}</strong>
                  </p>
                  <p>
                    <span>{monthBefore(month)}</span>
                    <span>{before[day] === undefined ? "No such day" : rupiah(before[day])}</span>
                  </p>
                </div>
              </>
            )}
          </Pointable>
          <div aria-hidden className={s.axis}>
            {[1, 8, 15, 22, days.length].map((d) => (
              <span key={d}>
                {d} {months[month]}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/** Bars with the highest one in green, and a box with details for the bar the visitor points at. */
function Bars({ label, values, lines, axis }: { label: string; values: number[]; lines: (i: number) => string[]; axis: string[] }) {
  const [active, setActive] = useState<number | null>(null);
  const most = Math.max(...values);
  const height = (value: number) => (value / most) * 100;
  return (
    <>
      <Pointable label={label} count={values.length} describe={(i) => lines(i).join(", ")} onPoint={setActive} className={s.bars}>
        {values.map((value, i) => (
          <span key={i} className={`${s.bar} ${i === active ? s.active : value === most ? s.best : ""}`} style={{ height: `${height(value)}%` }} />
        ))}
        {active !== null && (
          // The box starts at the left bar and ends at the right one, so it stays inside.
          <div
            className={s.tip}
            style={{
              left: `${((active + 0.5) / values.length) * 100}%`,
              bottom: `calc(${height(values[active])}% + 8px)`,
              transform: `translateX(-${(active / (values.length - 1)) * 100}%)`,
            }}
          >
            {lines(active).map((line, i) => (i ? <div key={line}>{line}</div> : <strong key={line}>{line}</strong>))}
          </div>
        )}
      </Pointable>
      <div aria-hidden className={`${s.axis} ${s.slots}`}>
        {axis.map((text) => (
          <span key={text}>{text}</span>
        ))}
      </div>
    </>
  );
}

export function BestDay({ summary, month }: { summary: Summary; month: number }) {
  const averages = summary.weekdays.map((day) => day.average);
  const best = Math.max(...averages);
  return (
    <div className={s.pane}>
      <h3 className={s.title}>Best day</h3>
      <p className={s.summary}>
        <strong>{weekdays[averages.indexOf(best)]}</strong> {rupiah(best)} on average
      </p>
      <Bars
        label="Sales by weekday"
        values={averages}
        lines={(i) => [weekdays[i], `${rupiah(averages[i])} on average`, `${rupiah(summary.weekdays[i].total)} in ${months[month]}`]}
        axis={weekdays.map((name) => name.slice(0, 2))}
      />
    </div>
  );
}

export function BusiestHour({ summary, month }: { summary: Summary; month: number }) {
  const { hours } = summary;
  const most = Math.max(...hours);
  const total = sum(hours);
  return (
    <div className={s.pane}>
      <h3 className={s.title}>Busiest hour</h3>
      <p className={s.summary}>
        <strong>{hours.indexOf(most) + FIRST_HOUR}:00</strong> {number(most)} invoices
      </p>
      <Bars
        label="Invoices by hour"
        values={hours}
        lines={(i) => [
          `${i + FIRST_HOUR}:00–${i + FIRST_HOUR + 1}:00`,
          `${number(hours[i])} invoices`,
          `${percent(hours[i], total)} of ${months[month]}`,
        ]}
        axis={hours.map((_, i) => String(i + FIRST_HOUR))}
      />
    </div>
  );
}

export function BestSellers({ summary }: { summary: Summary }) {
  return (
    <div className={s.pane}>
      <h3 className={s.title}>Best sellers</h3>
      <ol className="mt-2">
        {summary.sellers.map((product) => (
          <li key={product.name} className="py-1">
            <p className={s.line}>
              <span title={product.name}>{product.name}</span>
              <strong>{rupiah(product.sales)}</strong>
            </p>
            <span className={s.sellerBar} style={{ width: `${(product.sales / summary.sellers[0].sales) * 100}%` }} />
          </li>
        ))}
      </ol>
    </div>
  );
}
