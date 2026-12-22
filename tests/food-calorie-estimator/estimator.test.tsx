// Component tests for the estimator: calories and macros, portions, guesses, errors, privacy, and the scan pause.
import { act, cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { metadata, type Reply, type Request } from "@/components/food-calorie-estimator/classifier/model";
import { Estimator } from "@/components/food-calorie-estimator/Estimator";

// The page's own nutrition table is replaced, so the expected numbers are easy to check by hand.
vi.mock("@/components/food-calorie-estimator/foods.json", () => {
  const food = (class_id: string, name: string, kcal: number, portion_g: number | null) => ({
    class_id, name, portion_g, method: "direct",
    per_100g: { kcal_per_100g: kcal, protein_g: 10, fat_g: 5, carb_g: 20 },
    nutrition: { entry: name, source: "USDA FoodData Central", links: ["https://example.org/entry"] }, portion_from: null,
  });
  const foods = [
    food("pizza", "Pizza", 180, 200),
    food("steak", "Steak", 336, 25),
    food("filet_mignon", "Filet mignon", 100, 40),
    food("takoyaki", "Takoyaki", 20, null),
  ];
  return { default: { range: [0.7, 1.3], foods } };
});

/** The model's answer: a probability for each of the 101 dishes. The dishes above always make up the top three. */
const found = (shares: Record<string, number>): Reply => {
  const all: Record<string, number> = { pizza: 0.003, steak: 0.002, filet_mignon: 0.001, ...shares };
  return { id: 0, ok: true, ms: 1234, probabilities: metadata.names.map((n) => all[n] ?? 0.0001) };
};

let lessMotion = true; // most tests skip the scan pause; one test below checks it
const media = () => ({ matches: lessMotion, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} });

// Browser APIs jsdom lacks are set for each test and put back (or removed) afterwards.
const replaced: [object, string, PropertyDescriptor | undefined][] = [];
const stubProp = (owner: object, key: string, value: unknown) => {
  replaced.push([owner, key, Object.getOwnPropertyDescriptor(owner, key)]);
  Object.defineProperty(owner, key, { value, configurable: true, writable: true });
};

// Stands in for the Web Worker; the real one runs in the end-to-end tests.
let answer: Reply | null; // null: the model is still busy
let worker: { onmessage?: (event: { data: Reply }) => void };
class FakeWorker {
  onmessage?: (event: { data: Reply }) => void;
  constructor() {
    worker = this;
  }
  postMessage({ id }: Request) {
    const reply = answer;
    if (reply) queueMicrotask(() => this.onmessage?.({ data: { ...reply, id } as Reply }));
  }
  terminate() {}
}

beforeEach(() => {
  answer = found({ pizza: 0.6, steak: 0.3, filet_mignon: 0.005 });
  lessMotion = true;
  vi.stubGlobal("matchMedia", vi.fn(media));
  vi.stubGlobal("Worker", FakeWorker);
  vi.stubGlobal("fetch", vi.fn());
  stubProp(URL, "createObjectURL", () => "blob:photo");
  stubProp(URL, "revokeObjectURL", vi.fn());
  stubProp(Element.prototype, "scrollIntoView", vi.fn());
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  for (const [owner, key, original] of replaced.splice(0).reverse()) {
    if (original) Object.defineProperty(owner, key, original);
    else delete (owner as Record<string, unknown>)[key];
  }
});

const total = () => screen.getByTestId("total-kcal").textContent;
async function upload() {
  const user = userEvent.setup();
  render(<Estimator />);
  await user.upload(screen.getByLabelText("Photo file"), new File(["x"], "secret-name.jpg", { type: "image/jpeg" }));
  return user;
}

const macro = (name: string) => screen.getByText(name, { selector: "dt" }).nextSibling?.textContent;

test("the meal shows calories and macros, and editing the grams recalculates them", async () => {
  const user = await upload();
  expect(await screen.findByRole("heading", { name: "Pizza, 60% sure" })).toBeTruthy();
  expect(screen.getByText(/Steak came second at 30%/)).toBeTruthy();
  expect(total()).toBe("252–468"); // 200 g x 1.8 = 360 kcal, times 0.7 and 1.3
  expect([macro("Protein"), macro("Fat"), macro("Carbs")]).toEqual(["20 g", "10 g", "40 g"]); // 10, 5, 20 per 100 g

  const grams = screen.getByRole("spinbutton", { name: "Pizza grams" });
  await user.clear(grams);
  await user.type(grams, "100");
  expect(total()).toBe("126–234");
  expect(macro("Protein")).toBe("10 g");

  await user.click(screen.getByRole("button", { name: "1½ portions" }));
  expect((grams as HTMLInputElement).value).toBe("300");
  expect(total()).toBe("378–702");
});

test("a dish without a sourced portion counts once the visitor enters a weight", async () => {
  answer = found({ takoyaki: 0.9 });
  const user = await upload();
  expect(await screen.findByText("Not counted yet. Enter the weight below.")).toBeTruthy();
  expect(macro("Protein")).toBe("–");
  await user.type(screen.getByRole("spinbutton", { name: "Takoyaki grams" }), "100");
  expect(total()).toBe("14–26");
  expect(screen.queryByText("Not counted yet. Enter the weight below.")).toBeNull();
});

test("an unsure dish offers three guesses, and picking one settles it", async () => {
  answer = found({ steak: 0.5, filet_mignon: 0.3, pizza: 0.005 });
  const user = await upload();
  expect(await screen.findByRole("heading", { name: "Not sure" })).toBeTruthy();
  expect(screen.getByText(/Based on a guess/)).toBeTruthy();
  const guesses = screen.getByRole("region", { name: "Top three guesses" });
  const buttons = within(guesses).getAllByRole("button");
  expect(buttons.map((b) => b.getAttribute("aria-label"))).toEqual(["Steak, 50%", "Filet mignon, 30%", "Pizza, <1%"]);
  expect(buttons[0].getAttribute("aria-pressed")).toBe("true");
  await user.click(buttons[1]);
  expect(buttons[1].getAttribute("aria-pressed")).toBe("true");
  expect(screen.queryByText("Unsure")).toBeNull();
  expect(screen.queryByText(/Based on a guess/)).toBeNull();
  expect((screen.getByRole("spinbutton", { name: "Filet mignon grams" }) as HTMLInputElement).value).toBe("40");
  expect(total()).toBe("28–52");
});

test("the dish can be changed by searching all dishes", async () => {
  const user = await upload();
  await user.click(await screen.findByRole("button", { name: "Pizza, change dish" }));
  await user.type(screen.getByRole("combobox"), "mignon{Enter}");
  expect(total()).toBe("28–52");
  // The guesses follow: filet mignon was the third guess.
  const guesses = screen.getByRole("region", { name: "Top three guesses" });
  expect(within(guesses).getAllByRole("button").map((b) => b.getAttribute("aria-pressed"))).toEqual(["false", "false", "true"]);
});

test("the result is about the photo only: no extra dishes and no evaluation button", async () => {
  await upload();
  await screen.findByTestId("total-kcal");
  expect(screen.queryByRole("button", { name: /Add a dish/ })).toBeNull();
  expect(screen.queryByRole("link", { name: "See the full evaluation" })).toBeNull();
  expect(screen.queryByRole("button", { name: /details/i })).toBeNull();
  // Sources are shown without opening anything.
  expect(screen.getByRole("link", { name: "USDA FoodData Central" }).getAttribute("href")).toBe("https://example.org/entry");
});

test("about this photo uses the test-set numbers for the recognized dish", async () => {
  await upload();
  const about = await screen.findByRole("region", { name: "About this photo" });
  // From evaluation.json, written by the estimator repo: pizza was named right on 94% of its 250 test photos.
  expect(within(about).getByText("Pizza, test photos named right").nextSibling?.textContent).toBe("94%");
  expect(within(about).getByText("Lasagna, 7 of 250")).toBeTruthy();
  expect(within(about).getByText("55% or more")).toBeTruthy();
  expect(within(about).getByText("1.2 s")).toBeTruthy();
});

test("a file that isn't a photo shows a readable message and the upload area", async () => {
  answer = { id: 0, ok: false, failed: "photo" };
  await upload();
  expect((await screen.findByRole("alert")).textContent).toBe("That file isn't a photo this browser can open. Use a JPEG, PNG, or WebP.");
  expect(screen.getByRole("button", { name: "Choose a photo" })).toBeTruthy();
});

test("a model that can't be loaded shows a message, and the next photo tries again", async () => {
  answer = { id: 0, ok: false, failed: "model" };
  const user = await upload();
  expect((await screen.findByRole("alert")).textContent).toContain("The model couldn't be loaded.");
  answer = found({ pizza: 0.6 });
  await user.upload(screen.getByLabelText("Photo file"), new File(["x"], "b.jpg", { type: "image/jpeg" }));
  expect(await screen.findByTestId("total-kcal")).toBeTruthy();
});

test("the download of the model is shown while it arrives", async () => {
  answer = null;
  await upload();
  act(() => worker.onmessage!({ data: { download: 0.4 } }));
  expect(await screen.findByText("Getting the model, 40%")).toBeTruthy();
  act(() => worker.onmessage!({ data: { download: null } }));
  expect(await screen.findByText("Recognizing the dish…")).toBeTruthy();
});

test("nothing is stored in the browser and the photo isn't sent", async () => {
  const store = vi.spyOn(Storage.prototype, "setItem");
  await upload();
  await screen.findByTestId("total-kcal");
  expect(store).not.toHaveBeenCalled();
  expect(fetch).not.toHaveBeenCalled();
});

test("the photo is scanned for a moment before the result shows", async () => {
  lessMotion = false;
  await upload();
  const status = await screen.findByRole("status");
  expect(within(status).getByRole("img", { name: "Your photo, being scanned" })).toBeTruthy();
  // The model answered at once, but the result waits for one full pass of the line.
  await new Promise((r) => setTimeout(r, 1000));
  expect(screen.queryByTestId("total-kcal")).toBeNull();
  expect(await screen.findByTestId("total-kcal", {}, { timeout: 4000 })).toBeTruthy();
});
