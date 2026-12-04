import { CHANCE_LEVELS, makeWeekRange } from "@pudersakert/core";
import { describe, expect, it } from "vitest";
import {
  formatChanceLimits,
  formatCm,
  formatDateSpan,
  formatList,
  formatPercent,
  formatRangeDates,
  formatSafety,
  formatSeasonTime,
  formatWeekOption,
  formatWeeks,
  formatWeeksWithDates,
} from "./format";

const range = (start: number, end: number) => makeWeekRange(start, end)!;

describe("format", () => {
  it("skriver veckor som v.8 eller v.51–2", () => {
    expect(formatWeeks(range(8, 8))).toBe("v.8");
    expect(formatWeeks(range(51, 2))).toBe("v.51–2");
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

  it("skriver chansnivåernas gränser i procent från CHANCE_LEVELS", () => {
    expect(formatPercent(0.45)).toBe("45\u00a0%");
    expect(CHANCE_LEVELS.map(formatChanceLimits)).toEqual([
      "45\u00a0% eller mer",
      "30–44\u00a0%",
      "10–29\u00a0%",
      "under 10\u00a0%",
    ]);
  });

  it("räknar upp med komma och och", () => {
    expect(formatList([])).toBe("");
    expect(formatList(["Narvik"])).toBe("Narvik");
    expect(formatList(["Narvik", "Åre"])).toBe("Narvik och Åre");
    expect(formatList(["Narvik", "Riksgränsen", "St. Anton"])).toBe(
      "Narvik, Riksgränsen och St. Anton",
    );
  });
});

describe("datum för veckor", () => {
  // Säsongen 2026/27: v.1 2027 börjar måndag 4 januari.
  const season = 2026;

  it("skriver ett datumspann med kort månadsnamn", () => {
    expect(formatDateSpan("2027-02-22", "2027-02-28")).toBe("22–28 feb");
    expect(formatDateSpan("2027-03-29", "2027-04-04")).toBe("29 mar–4 apr");
    expect(formatDateSpan("2026-12-28", "2027-01-03")).toBe("28 dec–3 jan");
  });

  it("ger veckoväljarens alternativ med datum", () => {
    expect(formatWeekOption(season, 8)).toBe("v.8 · 22–28 feb");
    expect(formatWeekOption(season, 40)).toBe("v.40 · 28 sep–4 okt");
    expect(formatWeekOption(season, 52)).toBe("v.52 · 21–27 dec");
    expect(formatWeekOption(season, 1)).toBe("v.1 · 4–10 jan");
  });

  it("ger datum för ett intervall, måndag till söndag", () => {
    expect(formatRangeDates(season, range(8, 10))).toBe("22 feb–14 mar");
    expect(formatRangeDates(season, range(52, 1))).toBe("21 dec–10 jan");
    expect(formatWeeksWithDates(season, range(8, 8))).toBe("v.8 (22–28 feb)");
  });

  it("beskriver tiden på året i ord", () => {
    expect(formatSeasonTime(season, range(1, 2))).toBe("början av januari");
    expect(formatSeasonTime(season, range(10, 11))).toBe("mitten av mars");
    expect(formatSeasonTime(season, range(1, 4))).toBe("januari");
    expect(formatSeasonTime(season, range(6, 7))).toBe("mitten av februari");
    expect(formatSeasonTime(season, range(4, 6))).toBe(
      "slutet av januari–mitten av februari",
    );
    expect(formatSeasonTime(season, range(50, 4))).toBe("december–januari");
  });
});
