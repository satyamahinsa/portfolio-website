// The order rule and the monthly figures.
import { expect, test } from "vitest";
import { data, type Choice } from "@/components/stok-pintar/data";
import { dateAfter, rupiah } from "@/components/stok-pintar/format";
import { emptyAfter, planProduct, planProducts } from "@/components/stok-pintar/restock";
import { dailySales, monthSummary, roundUp } from "@/components/stok-pintar/sales";

const product = (stock: number, soldIn28Days: number) => ({ name: "Test", category: "OTC", unit: "pcs", stock, soldIn28Days, price: 1000 });

test("a product is ordered now, soon, not yet or not at all", () => {
  // One unit is sold per day, so stock equals days left. Delivery takes 3 days.
  const status = (stock: number) => planProduct(product(stock, 28), 3, 14).status;
  expect([0, 3, 4, 10, 11, 90, 91].map(status)).toEqual(["now", "now", "soon", "soon", "enough", "enough", "hold"]);
});

test("order quantity is daily sales times days to cover, minus stock", () => {
  expect(planProduct(product(2, 28), 3, 14)).toMatchObject({ quantity: 15, value: 15000 });
  expect(planProduct(product(0, 30), 3, 14).quantity).toBe(19); // 18.2 is rounded up
  expect(planProduct(product(50, 28), 3, 14).quantity).toBe(0);
});

test("products without recent sales are never ordered", () => {
  expect(planProduct(product(5, 0), 3, 14).status).toBe("hold");
  expect(planProduct(product(0, 0), 3, 14).quantity).toBe(0);
});

test("a longer delivery time never lowers the number of orders, and the forecast only goes up", () => {
  const rises = (values: number[]) => expect(values).toEqual([...values].sort((a, b) => a - b));
  rises(Array.from({ length: 14 }, (_, i) => planProducts(data.products, "All", i + 1, 14).filter((p) => p.quantity).length));
  const plan = planProducts(data.products, "All", 3, 14);
  rises(Array.from({ length: 31 }, (_, day) => emptyAfter(plan, day)));
});

test("months are cut from the daily data at the right days", () => {
  const cut = Array.from({ length: 13 }, (_, i) => dailySales(data, "OTC", i - 1));
  expect(cut.map((days) => days.length)).toEqual([31, 31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]);
  expect(cut.flat()).toEqual(data.daily.OTC);
});

test("every month and category has complete figures", () => {
  for (const category of ["All", "Generic", "OTC", "Patent"] as Choice[]) {
    for (let month = 0; month < 12; month += 1) {
      const summary = monthSummary(data, category, month);
      expect(summary.sellers).toHaveLength(5);
      expect([summary.average, summary.salesChange, summary.invoicesChange, ...summary.weekdays.map((d) => d.average)].every(Number.isFinite)).toBe(true);
      expect(summary.weekdays.reduce((total, day) => total + day.total, 0)).toBe(summary.sales);
      expect(roundUp(Math.max(...summary.days))).toBeGreaterThanOrEqual(Math.max(...summary.days));
    }
  }
});

test("text formats", () => {
  expect(rupiah(230_842_000)).toBe("Rp 230.8M");
  expect(rupiah(32_450)).toBe("Rp 32,450");
  expect(dateAfter("2025-12-31", 14)).toBe("14 Jan");
});
