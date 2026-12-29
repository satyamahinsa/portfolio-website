// Works out the monthly sales figures from the daily data.
import { categories, type Choice, type Data } from "./data";

export const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);
const daysIn = (month: number) => new Date(Date.UTC(2025, month + 1, 0)).getUTCDate();

/** Sales per day of one month. Month 0 is January 2025, -1 is December 2024. */
export function dailySales(data: Data, category: Choice, month: number) {
  let start = 0;
  for (let m = -1; m < month; m += 1) start += daysIn(m);
  const names = category === "All" ? categories : [category];
  return Array.from({ length: daysIn(month) }, (_, day) => sum(names.map((name) => data.daily[name][start + day])));
}

/** Average and total sales for Monday to Sunday. */
function weekdaySales(days: number[], month: number) {
  return Array.from({ length: 7 }, (_, weekday) => {
    const values = days.filter((_, i) => (new Date(Date.UTC(2025, month, i + 1)).getUTCDay() + 6) % 7 === weekday);
    return { total: sum(values), average: sum(values) / values.length };
  });
}

/** Everything the dashboard shows for one month and category. */
export function monthSummary(data: Data, category: Choice, month: number) {
  const days = dailySales(data, category, month);
  const before = dailySales(data, category, month - 1);
  const sales = sum(days);
  const salesBefore = sum(before);
  // The invoice list starts one month earlier, in December 2024.
  const invoices = data.invoices[category][month + 1];
  const invoicesBefore = data.invoices[category][month];
  const names = category === "All" ? categories : [category];
  const change = (now: number, then: number) => (now / then - 1) * 100;
  return {
    days,
    before,
    sales,
    invoices,
    average: sales / invoices,
    salesChange: change(sales, salesBefore),
    invoicesChange: change(invoices, invoicesBefore),
    averageChange: change(sales / invoices, salesBefore / invoicesBefore),
    mix: categories.map((name) => ({ name, sales: sum(dailySales(data, name, month)) })),
    hours: data.hourly[category][month],
    weekdays: weekdaySales(days, month),
    sellers: names
      .flatMap((name) => data.topProducts[name][month])
      .sort((a, b) => b.sales - a.sales)
      .slice(0, 5),
  };
}
export type Summary = ReturnType<typeof monthSummary>;

/** A round number just above the highest value, for the top of the chart. */
export function roundUp(value: number) {
  const size = 10 ** Math.floor(Math.log10(value));
  return [1, 1.2, 1.6, 2, 3, 4, 5, 6, 8, 10].map((step) => step * size).find((top) => top >= value) ?? value;
}
