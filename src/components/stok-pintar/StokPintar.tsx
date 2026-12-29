"use client";

// The hero and the dashboard. They share the delivery time and the stock cover, so both always show the same answer.

import { useState } from "react";
import { ChevronLeft, ChevronRight, Package } from "lucide-react";
import { data, type Choice } from "./data";
import { months } from "./format";
import { Hero } from "./Hero";
import { Orders } from "./Orders";
import { planProducts } from "./restock";
import { BestDay, BestSellers, BusiestHour, DailyChart, Totals } from "./SalesPanes";
import { monthSummary } from "./sales";
import { StockToBuy } from "./StockToBuy";
import s from "./stok-pintar.module.css";

const choices: Choice[] = ["All", "Generic", "OTC", "Patent"];

export function StokPintar() {
  const [category, setCategory] = useState<Choice>("All");
  const [month, setMonth] = useState(11);
  const [leadDays, setLeadDays] = useState(3);
  const [coverDays, setCoverDays] = useState(14);

  const summary = monthSummary(data, category, month);
  const plan = planProducts(data.products, category, leadDays, coverDays);
  const view = `${category}-${month}`; // as a key, it clears what a chart was pointing at

  return (
    <>
      <div className="mx-auto max-w-6xl">
        <Hero plan={planProducts(data.products, "All", leadDays, coverDays)} />
      </div>

      <div className="mx-auto mt-16 max-w-[1480px]">
        <section id="dashboard" aria-labelledby="dashboard-title" className={s.dashboard}>
          <div className={s.toolbar}>
            <h2 id="dashboard-title" className="flex items-center gap-2.5 text-lg font-semibold tracking-tight">
              <span aria-hidden className="grid size-7 place-items-center rounded-[9px] bg-(--fresh) text-(--fresh-ink)">
                <Package className="size-4" />
              </span>
              StokPintar
            </h2>
            <div role="group" aria-label="Category" className="flex flex-wrap gap-0.5">
              {choices.map((name) => (
                <button key={name} type="button" aria-pressed={name === category} onClick={() => setCategory(name)} className={s.tab}>
                  {name === "All" ? "All products" : name}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1">
              <button type="button" aria-label="Previous month" disabled={month === 0} onClick={() => setMonth(month - 1)} className={s.round}>
                <ChevronLeft aria-hidden className="size-4" />
              </button>
              <span aria-live="polite" className="min-w-21 text-center font-mono font-medium tracking-tighter">
                {months[month]} 2025
              </span>
              <button type="button" aria-label="Next month" disabled={month === 11} onClick={() => setMonth(month + 1)} className={s.round}>
                <ChevronRight aria-hidden className="size-4" />
              </button>
            </div>
          </div>
          <div className={`${s.panes} ${s.top}`}>
            <Totals summary={summary} month={month} />
            <DailyChart key={view} summary={summary} category={category} month={month} />
          </div>
          <div className={`${s.panes} ${s.charts}`}>
            <BestDay key={`day-${view}`} summary={summary} month={month} />
            <BusiestHour key={`hour-${view}`} summary={summary} month={month} />
          </div>
          <div className={`${s.panes} ${s.stock}`}>
            <BestSellers summary={summary} />
            <StockToBuy key={category} plan={plan} />
          </div>
        </section>

        <Orders plan={plan} leadDays={leadDays} coverDays={coverDays} onLeadDays={setLeadDays} onCoverDays={setCoverDays} />
      </div>
    </>
  );
}
