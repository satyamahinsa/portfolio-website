// The dashboard's controls, on the real data.
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { StokPintar } from "@/components/stok-pintar/StokPintar";

beforeEach(() => {
  // The hero's animations wait for this browser API, which jsdom lacks.
  vi.stubGlobal("IntersectionObserver", class { observe() {} unobserve() {} disconnect() {} });
  render(<StokPintar />);
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const button = (name: string | RegExp) => screen.getByRole<HTMLButtonElement>("button", { name });

test("the delivery time changes the hero and the order list together", () => {
  expect(screen.getByText("7 of 12 need an order")).toBeTruthy();
  const boxes = screen.getAllByRole("checkbox").length;
  expect(boxes).toBe(7);
  fireEvent.change(screen.getByRole("slider", { name: /Delivery takes/ }), { target: { value: "14" } });
  const after = screen.getAllByRole("checkbox").length;
  expect(after).toBeGreaterThan(boxes);
  expect(screen.getByText(`${after} of 12 need an order`)).toBeTruthy();
});

test("months stop at January and December", async () => {
  expect(button("Next month").disabled).toBe(true);
  for (let i = 0; i < 11; i += 1) await userEvent.click(button("Previous month"));
  expect(screen.getByText("Jan 2025")).toBeTruthy();
  expect(screen.getAllByText(/from Dec 2024/)).toHaveLength(3);
  expect(button("Previous month").disabled).toBe(true);
});

test("a category filters the sales and the stock, but not the hero", async () => {
  await userEvent.click(button("OTC"));
  expect(button("OTC").getAttribute("aria-pressed")).toBe("true");
  expect(screen.getByText(/^of 4 products need an order$|^of \d products need an order$/)).toBeTruthy();
  expect(screen.getByText("7 of 12 need an order")).toBeTruthy();
});

test("a product list opens, and Escape closes it and returns to its button", async () => {
  await userEvent.click(button("View products to buy now"));
  expect(within(screen.getByRole("list", { name: "Products to buy now" })).getAllByRole("listitem")).toHaveLength(4);
  await userEvent.keyboard("{Escape}");
  expect(screen.queryByRole("list", { name: "Products to buy now" })).toBeNull();
  expect(document.activeElement).toBe(button("View products to buy now"));
});

test("everything can be added to the order and cleared again", async () => {
  await userEvent.click(button("Add all"));
  expect(screen.getByText("7 of 7 added")).toBeTruthy();
  await userEvent.click(button("Clear order"));
  expect(screen.getByText("0 of 7 added")).toBeTruthy();
});

test("arrow keys read the daily sales chart", () => {
  const chart = screen.getByRole("slider", { name: "Daily sales" });
  fireEvent.keyDown(chart, { key: "End" });
  expect(chart.getAttribute("aria-valuetext")).toMatch(/^31 Dec, Rp /);
  expect(within(chart).getByText("31 Dec")).toBeTruthy();
  fireEvent.keyDown(chart, { key: "Escape" });
  expect(within(chart).queryByText("31 Dec")).toBeNull();
});
