// The order rule: which products to buy, and how many.
import type { Choice, Product } from "./data";

const DEMAND_DAYS = 28;
const SOON_DAYS = 7;
const HOLD_DAYS = 90;

export type Status = "now" | "soon" | "enough" | "hold";
export type Planned = Product & { daysLeft: number; status: Status; quantity: number; value: number };

/** Adds days left, status and order quantity to one product. */
export function planProduct(product: Product, leadDays: number, coverDays: number): Planned {
  const { stock, soldIn28Days, price } = product;
  // Without recent sales the stock never runs out, unless it is already empty.
  const daysLeft = stock <= 0 ? 0 : soldIn28Days > 0 ? (stock * DEMAND_DAYS) / soldIn28Days : Infinity;

  let status: Status = "enough";
  if (daysLeft <= leadDays) status = "now";
  else if (daysLeft <= leadDays + SOON_DAYS) status = "soon";
  else if (daysLeft > HOLD_DAYS) status = "hold";

  // Multiply before dividing, so whole numbers stay whole and are not rounded up.
  const target = (soldIn28Days * (leadDays + coverDays)) / DEMAND_DAYS;
  const quantity = status === "now" || status === "soon" ? Math.max(0, Math.ceil(target - stock)) : 0;
  return { ...product, daysLeft, status, quantity, value: quantity * price };
}

/** Plans every product in a category, the most urgent first. */
export function planProducts(products: Product[], category: Choice, leadDays: number, coverDays: number) {
  return products
    .filter((product) => category === "All" || product.category === category)
    .map((product) => planProduct(product, leadDays, coverDays))
    .sort((a, b) => a.daysLeft - b.daysLeft || a.name.localeCompare(b.name));
}

/** How many products have no stock left after `days` without any order. */
export const emptyAfter = (plan: Planned[], days: number) => plan.filter((product) => product.daysLeft <= days).length;

export const orderValue = (plan: Planned[]) => plan.reduce((total, product) => total + product.value, 0);
