// Component tests: a poster, errors, posters without text, and news about a poster that was replaced.
import { act, cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { Checker } from "@/components/online-gambling-poster-classification/Checker";
import type { Reply, Request } from "@/components/online-gambling-poster-classification/reader/model";
import { sureness } from "@/components/online-gambling-poster-classification/answer";

/** Stands in for the Web Worker; the real one runs in the end-to-end tests. */
class FakeWorker {
  static all: FakeWorker[] = [];
  asked: Request[] = [];
  stopped = false;
  onmessage?: (event: { data: Reply }) => void;
  onerror?: () => void;
  constructor() {
    FakeWorker.all.push(this);
  }
  postMessage(request: Request) {
    this.asked.push(request);
  }
  terminate() {
    this.stopped = true;
  }
  say = (data: Reply) => act(async () => this.onmessage!({ data }));
}

const media = () => ({ matches: true, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} });

beforeEach(() => {
  FakeWorker.all = [];
  vi.stubGlobal("Worker", FakeWorker);
  vi.stubGlobal("matchMedia", media);
  let n = 0;
  URL.createObjectURL = vi.fn(() => `blob:${n++}`);
  URL.revokeObjectURL = vi.fn();
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const png = (name = "poster.png") => new File(["x"], name, { type: "image/png" });
const upload = (file = png()) => userEvent.upload(screen.getByLabelText("Poster file"), file);
const box: [number, number][] = [[0, 0], [90, 0], [90, 20], [0, 20]];

test("nothing is loaded until the visitor brings something", () => {
  render(<Checker />);
  expect(FakeWorker.all).toHaveLength(0);
});

test("shows every step of a poster and frees it afterwards", async () => {
  const { unmount } = render(<Checker />);
  await upload();
  const [worker] = FakeWorker.all;
  await worker.say({ download: 0.42 });
  expect(screen.getByRole("status").textContent).toContain("42%");
  await worker.say({ download: null });
  await worker.say({ id: 0, step: "found", boxes: [box] });
  expect(screen.getByText("1 line of text found.")).toBeTruthy();
  await worker.say({ id: 0, step: "read", box: 0, text: "SL0T" });
  await worker.say({ id: 0, step: "done", words: [{ text: "slot", change: "corrected" }], p: 0.97, ms: 2100 });
  expect(screen.getByRole("heading", { name: "Gambling ad" })).toBeTruthy();
  expect(screen.getByRole("button", { name: "Check another poster" })).toBeTruthy();
  expect(screen.getByText(/one misread word first.*2\.1 s/)).toBeTruthy();
  unmount();
  expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:0");
  expect(worker.stopped).toBe(true);
});

test("ignores the answer about a poster that was replaced", async () => {
  render(<Checker />);
  await upload();
  await upload(png("second.png"));
  await FakeWorker.all[0].say({ id: 0, step: "done", words: [], p: 0.99, ms: 1 });
  expect(screen.queryByRole("heading", { name: "Gambling ad" })).toBeNull();
  await FakeWorker.all[0].say({ id: 1, step: "done", words: [], p: 0.01, ms: 1 });
  expect(screen.getByRole("heading", { name: "Not a gambling ad" })).toBeTruthy();
});

test("a poster without text gets no verdict", async () => {
  render(<Checker />);
  await upload();
  await FakeWorker.all[0].say({ id: 0, step: "found", boxes: [] });
  await FakeWorker.all[0].say({ id: 0, step: "done", words: [], p: null, ms: 900 });
  expect(screen.getByRole("heading", { name: "No text to judge" })).toBeTruthy();
});

test("explains problems", async () => {
  render(<Checker />);
  await upload();
  await FakeWorker.all[0].say({ id: 0, step: "failed", reason: "photo" });
  expect(screen.getByRole("alert").textContent).toContain("isn't an image");
  expect(screen.getByRole("button", { name: /Upload a poster/ })).toBeTruthy();
  await upload();
  await FakeWorker.all[0].say({ id: 1, step: "failed", reason: "model" });
  expect(screen.getByRole("alert").textContent).toContain("couldn't be loaded");
  await upload();
  await act(async () => FakeWorker.all[0].onerror!());
  expect(screen.getByRole("alert").textContent).toContain("Reload the page");
  const large = png();
  Object.defineProperty(large, "size", { value: 31 * 1024 * 1024 });
  await upload(large);
  expect(screen.getByRole("alert").textContent).toContain("over 30 MB");
});

test("never claims to be fully sure", () => {
  expect(sureness(0.99996)).toBe("over 99.9%");
  expect(sureness(0.0004)).toBe("over 99.9%");
  expect(sureness(0.6601)).toBe("66%");
});
