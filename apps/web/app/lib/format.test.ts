import { makeWeekRange } from "@pudersakert/core";
import { describe, expect, it } from "vitest";
import { formatCm, formatSafety, formatWeeks, safetyStep } from "./format";

describe("format", () => {
  it("skriver veckor som v.8 eller v.51–2", () => {
    expect(formatWeeks(makeWeekRange(8, 8)!)).toBe("v.8");
    expect(formatWeeks(makeWeekRange(51, 2)!)).toBe("v.51–2");
  });

  it("skriver pudersäkerhet som X av N vintrar, utan ordet eller kort", () => {
    const safety = { hits: 9, seasons: 10, ratio: 0.9 };
    expect(formatSafety(safety)).toBe("9 av 10 vintrar");
    expect(formatSafety({ hits: 1, seasons: 1, ratio: 1 })).toBe(
      "1 av 1 vinter",
    );
    expect(formatSafety(safety, "count")).toBe("9 av 10");
    expect(formatSafety(safety, "short")).toBe("9/10");
    expect(formatSafety({ hits: 0, seasons: 0, ratio: null })).toBe(
      "Data saknas",
    );
  });

  it("skriver cm eller streck", () => {
    expect(formatCm(57.6)).toBe("58 cm");
    expect(formatCm(null)).toBe("–");
  });

  it("delar in ratio i fem steg", () => {
    expect([0, 0.19, 0.2, 0.5, 0.79, 0.8, 1].map(safetyStep)).toEqual([
      1, 1, 2, 3, 4, 5, 5,
    ]);
  });
});
