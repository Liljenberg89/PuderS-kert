import { describe, expect, it } from "vitest";
import { bestPeriods, chanceLevel } from "./chance";
import { SEASON_WEEKS, type SeasonWeek } from "./constants";
import type { WeekProfile } from "./metrics";
import { weekDates } from "./season";

describe("chanceLevel", () => {
  it.each([
    [10, 10, "mycket-goda"],
    [9, 20, "mycket-goda"],
    [4, 10, "goda"],
    [3, 10, "goda"],
    [6, 20, "goda"],
    [2, 10, "sma"],
    [1, 10, "sma"],
    [2, 20, "sma"],
    [1, 20, "nastan-aldrig"],
    [0, 10, "nastan-aldrig"],
  ] as const)("%i av %i vintrar ger %s", (hits, seasons, level) => {
    expect(chanceLevel(hits / seasons)?.id).toBe(level);
  });

  it("ger null när ingen vinter kunde bedömas", () => {
    expect(chanceLevel(null)).toBeNull();
  });

  it("har en text per nivå", () => {
    expect(chanceLevel(0.5)?.label).toBe("Mycket goda chanser");
    expect(chanceLevel(0)?.label).toBe("Nästan aldrig");
  });
});

describe("weekDates", () => {
  it("ger måndag till söndag för en vecka i höstdelen av säsongen", () => {
    expect(weekDates(2026, 44)).toEqual({
      first: "2026-10-26",
      last: "2026-11-01",
    });
  });

  it("räknar veckorna efter nyår till nästa kalenderår", () => {
    expect(weekDates(2026, 8)).toEqual({
      first: "2027-02-22",
      last: "2027-02-28",
    });
    expect(weekDates(2026, 1)).toEqual({
      first: "2027-01-04",
      last: "2027-01-10",
    });
  });
});

function profile(ratios: Partial<Record<SeasonWeek, number>>): WeekProfile[] {
  return SEASON_WEEKS.map((week) => {
    const ratio = ratios[week] ?? 0;
    return {
      week,
      safety: { hits: Math.round(ratio * 10), seasons: 10, ratio },
      medianCm: 10,
      medianTempC: null,
      dryShare: null,
    };
  });
}

describe("bestPeriods", () => {
  it("slår ihop intilliggande veckor på bästa nivån till perioder, bästa först", () => {
    const periods = bestPeriods(
      profile({ 1: 0.3, 2: 0.4, 10: 0.5, 11: 0.5, 13: 0.3 }),
    );
    // Högsta nivån är "mycket goda" (v.10–11). v.1–2 och v.13 är bara "goda".
    expect(periods).toEqual([
      { range: { start: 10, end: 11 }, level: "mycket-goda" },
    ]);
  });

  it("tar med högst två perioder, sorterade på längd och sedan medelvärde", () => {
    const periods = bestPeriods(
      profile({ 44: 0.3, 1: 0.4, 2: 0.4, 5: 0.3, 6: 0.3 }),
    );
    expect(periods.map((p) => p.range)).toEqual([
      { start: 1, end: 2 },
      { start: 5, end: 6 },
    ]);
  });

  it("föredrar en längre period framför en enstaka vecka med högre andel", () => {
    // St. Anton-fallet: v.49 och v.5 har högst andel, men v.1–2 är en hel period.
    const periods = bestPeriods(
      profile({ 49: 0.55, 5: 0.55, 1: 0.45, 2: 0.45 }),
    );
    expect(periods.map((p) => p.range)).toEqual([
      { start: 1, end: 2 },
      { start: 49, end: 49 },
    ]);
  });

  it("räknar v.52 och v.1 som intilliggande", () => {
    expect(bestPeriods(profile({ 52: 0.5, 1: 0.5 }))).toEqual([
      { range: { start: 52, end: 1 }, level: "mycket-goda" },
    ]);
  });

  it("ger inga perioder när ingen vecka når små chanser", () => {
    expect(bestPeriods(profile({ 8: 0.05 }))).toEqual([]);
  });
});
