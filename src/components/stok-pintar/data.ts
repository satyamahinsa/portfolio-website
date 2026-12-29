// The figures behind the page. The stok-pintar project writes dashboard.json with SQL; do not edit it by hand.
import json from "./dashboard.json";

export const categories = ["Patent", "OTC", "Generic"] as const;
export type Category = (typeof categories)[number];
export type Choice = Category | "All";

type Part = { part: number; total: number };
export type Seller = { name: string; sales: number };
export type Product = { name: string; category: string; unit: string; stock: number; soldIn28Days: number; price: number };

export type Data = {
  stockDate: string;
  daily: Record<Category, number[]>; // rupiah per day, from 1 December 2024
  invoices: Record<Choice, number[]>; // per month, from December 2024
  hourly: Record<Choice, number[][]>; // invoices per hour from 7:00, for each month of 2025
  topProducts: Record<Category, Seller[][]>;
  products: Product[];
  findings: { stockCount: Part; repeatOrders: Part; unsoldStock: Part; emptyDays: Part; regularProducts: number };
};

export const data: Data = json;
