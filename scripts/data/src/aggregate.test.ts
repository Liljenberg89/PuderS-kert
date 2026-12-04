import { getResort, measurementElevation, seasonWeekIndex } from "@pudersakert/core";
import { ResortWeeklyFileSchema } from "@pudersakert/core/schemas";
import { describe, expect, it } from "vitest";
import { aggregateResort } from "./aggregate";
import { fakeSeasonResponse, snowAt } from "./testing";

const are = getResort("are")!;

describe("aggregateResort", () => {
  it("ger en fil som validerar, med mätpunkten från ortfilen och säsongerna sorterade", () => {
    const file = aggregateResort(
      are,
      [
        { startYear: 2024, response: fakeSeasonResponse(2024) },
        { startYear: 2023, response: fakeSeasonResponse(2023) },
      ],
      15,
    );
    expect(ResortWeeklyFileSchema.safeParse(file).success).toBe(true);
    expect(file.resortId).toBe("are");
    expect(file.measuredAt).toEqual({
      lat: are.lat,
      lon: are.lon,
      elevation: measurementElevation(are),
      gridElevation: 874,
      timeZone: "Europe/Stockholm",
    });
    expect(file.seasons.map((s) => s.season)).toEqual(["2023/24", "2024/25"]);
    // Ett riktigt svar (UTC, med LEAD_DAYS) täcker hela säsongen i lokal tid, även v.17 i sommartid.
    expect(file.seasons.map((s) => s.incompleteWeeks)).toEqual([[], []]);
    // fakeSeasonResponse har -8 °C varje timme.
    expect(file.seasons.every((s) => s.meanTempC.every((t) => t === -8))).toBe(true);
  });

  it("räknar en dump på 22 cm som en puderdag i rätt vecka", () => {
    const response = fakeSeasonResponse(2024, snowAt(2024, "2025-02-19T10:00Z", 22));
    const [row] = aggregateResort(are, [{ startYear: 2024, response }], 15).seasons;
    const v8 = seasonWeekIndex(8);
    expect(row?.powderDays[v8]).toBe(1);
    expect(row?.max24hCm[v8]).toBe(22);
    expect(row?.powderDays.reduce((a, b) => a + b, 0)).toBe(1);
  });

  it("använder gränsen som skickas in", () => {
    const response = fakeSeasonResponse(2024, snowAt(2024, "2025-02-19T10:00Z", 22));
    const [row] = aggregateResort(are, [{ startYear: 2024, response }], 25).seasons;
    expect(row?.powderDays.every((d) => d === 0)).toBe(true);
  });
});
