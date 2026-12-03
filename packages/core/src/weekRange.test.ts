import { describe, expect, it } from "vitest";
import {
  defaultWeek,
  formatWeekRange,
  makeWeekRange,
  parseHomeQuery,
  parseResortQuery,
  parseWeekRange,
  weeksInRange,
} from "./index";

/** Testhjälp: core har inga DOM-typer, så URLSearchParams byggs ur en enkel tolkning. */
function params(query = ""): { get(name: string): string | null } {
  const entries = new Map(
    query
      .split("&")
      .filter(Boolean)
      .map((pair) => pair.split("=") as [string, string]),
  );
  return { get: (name) => entries.get(name) ?? null };
}

describe("makeWeekRange", () => {
  it("godkänner start ≤ slut i säsongsordning, även över årsskiftet", () => {
    expect(makeWeekRange(8, 9)).toEqual({ start: 8, end: 9 });
    expect(makeWeekRange(51, 2)).toEqual({ start: 51, end: 2 });
  });

  it("avvisar omvänd ordning och veckor utanför säsongen", () => {
    expect(makeWeekRange(9, 8)).toBeNull();
    expect(makeWeekRange(2, 51)).toBeNull();
    expect(makeWeekRange(20, 21)).toBeNull();
    expect(makeWeekRange(53, 53)).toBeNull();
  });
});

describe("parseWeekRange", () => {
  it.each([
    ["8", { start: 8, end: 8 }],
    ["8-9", { start: 8, end: 9 }],
    ["51-2", { start: 51, end: 2 }],
    ["40-17", { start: 40, end: 17 }],
  ])("tolkar %s", (param, expected) => {
    expect(parseWeekRange(param)).toEqual(expected);
  });

  it.each([
    null,
    "",
    "abc",
    "9-8",
    "20",
    "8-",
    "-8",
    "8.5",
    "08-09x",
    "8-9-10",
  ])("ger null för %s", (param) => {
    expect(parseWeekRange(param)).toBeNull();
  });
});

describe("formatWeekRange", () => {
  it("är inversen av parseWeekRange", () => {
    for (const param of ["8", "8-9", "51-2"]) {
      const range = parseWeekRange(param);
      expect(range).not.toBeNull();
      if (range) expect(formatWeekRange(range)).toBe(param);
    }
  });
});

describe("weeksInRange", () => {
  it("ger veckorna i säsongsordning över årsskiftet", () => {
    const range = makeWeekRange(51, 2);
    expect(range && weeksInRange(range)).toEqual([51, 52, 1, 2]);
  });

  it("ger en vecka för ett intervall med samma start och slut", () => {
    const range = makeWeekRange(8, 8);
    expect(range && weeksInRange(range)).toEqual([8]);
  });
});

describe("defaultWeek", () => {
  it("ger nästa vecka när säsongen pågår", () => {
    expect(defaultWeek("2026-02-10")).toBe(8); // v.7 → v.8
    expect(defaultWeek("2026-12-03")).toBe(50); // v.49 → v.50
  });

  it("hoppar från v.52 till v.1", () => {
    expect(defaultWeek("2025-12-23")).toBe(1); // v.52 → v.1 (2026 har ingen v.53)
  });

  it("ger v.8 utanför säsongen och när nästa vecka ligger utanför", () => {
    expect(defaultWeek("2026-07-01")).toBe(8);
    expect(defaultWeek("2026-04-22")).toBe(8); // v.17 → v.18 är utanför
  });
});

describe("parseHomeQuery", () => {
  const today = "2026-07-01";

  it("ger standardvärden utan query", () => {
    expect(parseHomeQuery(params(), today)).toEqual({
      range: { start: 8, end: 8 },
      country: null,
      seasons: 10,
      favoritesOnly: false,
    });
  });

  it("tolkar giltiga värden", () => {
    expect(parseHomeQuery(params("v=8-9&land=AT&ar=20&fav=1"), today)).toEqual({
      range: { start: 8, end: 9 },
      country: "AT",
      seasons: 20,
      favoritesOnly: true,
    });
  });

  it("faller tillbaka på standard för ogiltiga värden", () => {
    expect(parseHomeQuery(params("v=9-8&land=DE&ar=7&fav=ja"), today)).toEqual({
      range: { start: 8, end: 8 },
      country: null,
      seasons: 10,
      favoritesOnly: false,
    });
  });
});

describe("parseResortQuery", () => {
  const known = new Set(["are", "chamonix"]);

  it("tolkar markerad vecka, jämförelse och period", () => {
    expect(
      parseResortQuery(params("v=8&jamfor=chamonix&ar=5"), "are", known),
    ).toEqual({
      highlight: { start: 8, end: 8 },
      compareId: "chamonix",
      seasons: 5,
    });
  });

  it("ignorerar jämförelse med sig själv och okända orter", () => {
    expect(
      parseResortQuery(params("jamfor=are"), "are", known).compareId,
    ).toBeNull();
    expect(
      parseResortQuery(params("jamfor=finns-inte"), "are", known).compareId,
    ).toBeNull();
  });

  it("ger ingen markering och standardperiod utan query", () => {
    expect(parseResortQuery(params(), "are", known)).toEqual({
      highlight: null,
      compareId: null,
      seasons: 10,
    });
  });
});
