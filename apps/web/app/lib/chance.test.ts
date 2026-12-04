import { describe, expect, it } from "vitest";
import { calendarSeason, chanceOf, levelRuns } from "./chance";

describe("chanceOf", () => {
  it("ger nivån för andelen, eller null utan data", () => {
    expect(chanceOf({ hits: 9, seasons: 20, ratio: 0.45 })?.id).toBe(
      "mycket-goda",
    );
    expect(chanceOf({ hits: 1, seasons: 20, ratio: 0.05 })?.id).toBe(
      "nastan-aldrig",
    );
    expect(chanceOf({ hits: 0, seasons: 0, ratio: null })).toBeNull();
  });
});

describe("calendarSeason", () => {
  it("tar säsongen efter den senaste i datan, oberoende av dagens datum", () => {
    const meta = { seasons: ["2024/25", "2025/26"] };
    expect(calendarSeason(meta, "2026-12-04")).toBe(2026);
    expect(calendarSeason(meta, "2030-01-01")).toBe(2026);
  });

  it("räknar från senaste avslutade säsong när meta saknas", () => {
    expect(calendarSeason(null, "2026-12-04")).toBe(2026);
    expect(calendarSeason(null, "2026-03-01")).toBe(2025);
  });
});

describe("levelRuns", () => {
  it("grupperar veckorna i sammanhängande intervall per nivå", () => {
    const profile = (
      [
        [40, 0.5],
        [41, 0.5],
        [42, 0.2],
        [43, 0.5],
        [44, null],
      ] as const
    ).map(([week, ratio]) => ({
      week,
      safety: { hits: 0, seasons: ratio === null ? 0 : 20, ratio },
      medianCm: null,
      medianTempC: null,
      dryShare: null,
    }));
    const runs = levelRuns(profile);
    expect(runs.get("mycket-goda")).toEqual([
      { start: 40, end: 41 },
      { start: 43, end: 43 },
    ]);
    expect(runs.get("sma")).toEqual([{ start: 42, end: 42 }]);
    expect(runs.get(null)).toEqual([{ start: 44, end: 44 }]);
    expect(runs.get("goda")).toBeUndefined();
  });
});
