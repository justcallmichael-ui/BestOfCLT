import { describe, expect, it } from "vitest";
import { seedLine, seedLabel } from "../lib/seed";

describe("seedLine", () => {
  it("maps overall seeds to NCAA seed lines", () => {
    const cases: Array<[number, number]> = [[1, 1], [4, 1], [5, 2], [20, 5], [45, 12], [61, 16], [64, 16]];
    for (const [overall, line] of cases) expect(seedLine(overall)).toBe(line);
  });
  it("labels with the overall rank", () => {
    expect(seedLabel(4)).toBe("1 seed, #4 overall");
    expect(seedLabel(20)).toBe("5 seed, #20 overall");
  });
});
