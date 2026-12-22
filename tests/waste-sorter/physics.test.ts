// The throw: where a pull lands, the guide dots, and the limits, on desktop and phone courts.
import { describe, expect, it } from "vitest";
import { aim, firstPull, guide, limitPull, positionAt, start, type Court } from "@/components/waste-sorter/throw/physics";

const labels = ["metal", "plastic", "paper", "glass", "shoes"];

function court(width: number, height: number, rim: number, photo: number, side: number, gap: number): Court {
  const bin = (width - 2 * side - 4 * gap) / 5;
  return { width, height, rim, photo, slots: labels.map((label, i) => ({ label, left: side + i * (bin + gap), right: side + i * (bin + gap) + bin })) };
}

const courts = {
  desktop: court(1100, 560, 128, 92, 132, 16),
  phone: court(318, 500, 120, 72, 4, 4),
  "small phone": court(270, 500, 120, 72, 4, 4),
};

describe.each(Object.entries(courts))("a throw on a %s", (_, c) => {
  const straight = (y: number) => aim(c, { x: 0, y }).outcome;

  it("lands in the middle bin with a straight, comfortable pull", () => {
    expect(aim(c, firstPull(c)).outcome).toEqual({ kind: "in", label: "paper" });
  });

  it("is too short with a weak pull and too long with the strongest one", () => {
    expect(straight(0.1 * c.height).kind).toBe("short");
    expect(straight(limitPull(c, { x: 0, y: 9999 }).y).kind).toBe("over");
  });

  it("leaves at least 16 pixels of pull that work", () => {
    const good = Array.from({ length: 200 }, (_, y) => y).filter((y) => straight(y).kind === "in");
    expect(good.length).toBeGreaterThanOrEqual(16);
    expect(good.at(-1)! - good[0]).toBe(good.length - 1);
  });

  it("can reach every bin, from left to right when the pull goes from right to left", () => {
    const { y } = firstPull(c);
    const reached: string[] = [];
    for (let x = 0.2 * c.height; x >= -0.2 * c.height; x--) {
      const { outcome } = aim(c, limitPull(c, { x, y }));
      if (outcome.kind === "in" && reached.at(-1) !== outcome.label) reached.push(outcome.label);
    }
    expect(reached).toEqual(labels);
  });

  it("crosses the rim on the way down, exactly at its arrival", () => {
    const thrown = aim(c, { x: 8, y: firstPull(c).y });
    expect(positionAt(thrown, thrown.arrival).y).toBeCloseTo(c.rim, 6);
    expect(thrown.arrival).toBeGreaterThan(thrown.peak);
    const top = positionAt(thrown, thrown.peak);
    expect(top.y + top.size / 2).toBeLessThan(c.rim + 5);
  });

  it("puts every guide dot on the path of the photo, up to 60% of the flight", () => {
    const thrown = aim(c, { x: 8, y: firstPull(c).y });
    const dots = guide(thrown);
    dots.forEach((dot, i) => expect(dot).toEqual(positionAt(thrown, (thrown.arrival * 0.6 * (i + 1)) / dots.length)));
    expect(dots.every((d, i) => i === 0 || d.size < dots[i - 1].size)).toBe(true);
  });

  it("starts where the photo rests", () => {
    expect(positionAt(aim(c, firstPull(c)), 0)).toEqual({ ...start(c), size: c.photo });
  });
});

it("misses when it comes down between two bins", () => {
  const c = courts.desktop;
  const { y } = firstPull(c);
  const outcomes = new Set<string>();
  for (let x = 0; x < 40; x += 0.25) outcomes.add(aim(c, { x, y }).outcome.kind);
  expect(outcomes).toEqual(new Set(["in", "wide"]));
});

it("ignores pulling up and limits long pulls", () => {
  const c = courts.desktop;
  expect(limitPull(c, { x: 0, y: -50 })).toEqual({ x: 0, y: 0 });
  expect(limitPull(c, { x: 500, y: 500 })).toEqual({ x: 112, y: 112 }); // the longest pull is 0.2 of the court height, 560
});
