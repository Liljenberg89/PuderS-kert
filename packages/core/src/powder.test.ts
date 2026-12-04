import { describe, expect, it } from "vitest";
import {
  dailySnow,
  isDryPowderDay,
  isPowderDay,
  POWDER_THRESHOLD_CM,
  seasonDateRange,
  weeklyAggregates,
  type HourlySnowfall,
} from "./index";
import { WeeklyAggregateSchema } from "./schemas";

const STOCKHOLM = "Europe/Stockholm"; // UTC+1 vintertid, UTC+2 sommartid
const HOUR = 3600;

/**
 * Timserie som börjar vid `startUtc` (ISO-tid i UTC). Värde i motsvarar timmen
 * (start + i h, start + (i+1) h], alltså Open-Meteos konvention "föregående timme".
 */
function hourly(startUtc: string, values: (number | null)[]): HourlySnowfall {
  return { firstHourEndUtc: Date.parse(startUtc) / 1000 + HOUR, values };
}

/** `hours` timmar med 0 cm, där `snow` sätter värden på timindex. */
function series(
  startUtc: string,
  hours: number,
  snow: Record<number, number | null> = {},
) {
  const values = Array.from({ length: hours }, (_, i) =>
    i in snow ? snow[i]! : 0,
  );
  return hourly(startUtc, values);
}

function powderDates(s: HourlySnowfall, timeZone = STOCKHOLM): string[] {
  return dailySnow(s, timeZone)
    .filter((day) => isPowderDay(day, POWDER_THRESHOLD_CM))
    .map((day) => day.date);
}

describe("puderdagar", () => {
  it("gränsen är 15 cm", () => {
    expect(POWDER_THRESHOLD_CM).toBe(15);
  });

  it("15 cm under ett dygn ger en puderdag", () => {
    // 2025-01-09 00:00Z i 4 dygn. 5 cm/h kl 10–13 UTC den 10:e (11–14 lokal tid).
    const s = series("2025-01-09T00:00Z", 96, { 34: 5, 35: 5, 36: 5 });
    expect(powderDates(s)).toEqual(["2025-01-10"]);
  });

  it("8 + 8 cm över midnatt ger en puderdag (dygnet då fönstret slutar)", () => {
    // Lokal 20–24 den 10:e = UTC 19–23 den 10:e (index 43–46). Lokal 00–04 den 11:e = index 47–50.
    const s = series("2025-01-09T00:00Z", 96, {
      43: 2,
      44: 2,
      45: 2,
      46: 2,
      47: 2,
      48: 2,
      49: 2,
      50: 2,
    });
    expect(powderDates(s)).toEqual(["2025-01-11"]);
  });

  it("3 cm per dygn i 7 dygn ger 0 puderdagar", () => {
    const s = hourly("2025-01-09T00:00Z", Array<number>(24 * 9).fill(3 / 24));
    expect(powderDates(s)).toEqual([]);
  });

  it("30 cm på 36 timmar ger puderdag två dygn i rad", () => {
    // Lokal 00:00 den 10:e = 23:00Z den 9:e = index 23.
    const snow: Record<number, number> = {};
    for (let i = 23; i < 23 + 36; i++) snow[i] = 30 / 36;
    const s = series("2025-01-09T00:00Z", 24 * 5, snow);
    expect(powderDates(s)).toEqual(["2025-01-10", "2025-01-11"]);
  });

  it("räknar inte samma dump flera gånger samma dygn", () => {
    const s = series("2025-01-09T00:00Z", 96, { 34: 20, 40: 20 });
    expect(powderDates(s)).toEqual(["2025-01-10"]);
  });

  it("räknar inte gårdagens dump som puderdag nästa dygn", () => {
    // 20 cm lokal 14–15 den 10:e. Morgonfönstren den 11:e innehåller snön men ingen av den föll den 11:e.
    const s = series("2025-01-09T00:00Z", 96, { 37: 20 });
    expect(powderDates(s)).toEqual(["2025-01-10"]);
  });
});

describe("dailySnow", () => {
  it("hanterar dygn med 23 timmar (sommartid börjar 2025-03-30)", () => {
    const s = hourly("2025-03-28T00:00Z", Array<number>(24 * 4).fill(1));
    const day = dailySnow(s, STOCKHOLM).find((d) => d.date === "2025-03-30");
    expect(day).toMatchObject({ totalCm: 23, complete: true });
  });

  it("hanterar dygn med 25 timmar (sommartid slutar 2025-10-26)", () => {
    const s = hourly("2025-10-24T00:00Z", Array<number>(24 * 4).fill(1));
    const day = dailySnow(s, STOCKHOLM).find((d) => d.date === "2025-10-26");
    expect(day).toMatchObject({ totalCm: 25, complete: true });
  });

  it("gör dygnet ofullständigt om timdata saknas", () => {
    const s = series("2025-01-09T00:00Z", 96, { 40: null });
    const days = dailySnow(s, STOCKHOLM);
    expect(days.find((d) => d.date === "2025-01-10")?.complete).toBe(false);
    expect(days.find((d) => d.date === "2025-01-11")?.complete).toBe(false); // fönster med luckan
  });

  it("gör seriens första och sista dygn ofullständiga", () => {
    const days = dailySnow(series("2025-01-09T00:00Z", 96), STOCKHOLM);
    expect(days[0]?.complete).toBe(false);
    expect(days.at(-1)?.complete).toBe(false);
    expect(days.slice(1, -1).every((d) => d.complete)).toBe(true);
  });

  it("tål flyttalsfel i summan", () => {
    const s = hourly("2025-01-09T00:00Z", Array<number>(72).fill(0.625)); // 15 cm per 24 h
    expect(powderDates(s)).toContain("2025-01-10");
  });
});

describe("temperatur", () => {
  // 2025-02-10 00:00 lokal tid i Stockholm är 2025-02-09 23:00 UTC.
  const START = "2025-02-09T23:00:00Z";

  /** Tre dygn: 15 cm under dygn 2 (timme 30–32), med temperatur per timme. */
  function withTemp(temp: (i: number) => number | null): HourlySnowfall {
    const base = series(START, 72, { 30: 5, 31: 5, 32: 5 });
    return { ...base, temperatureC: base.values.map((_, i) => temp(i)) };
  }

  it("ger dygnets medeltemperatur och temperaturen när snön föll", () => {
    // Kallt på natten (-12), mildare på dagen (-2). Snön föll på natten.
    const s = withTemp((i) => (i % 24 < 12 ? -12 : -2));
    const day = dailySnow(s, STOCKHOLM).find((d) => d.date === "2025-02-11")!;
    expect(day.meanTempC).toBe(-7);
    expect(day.snowTempC).toBe(-12);
    expect(isDryPowderDay(day, POWDER_THRESHOLD_CM)).toBe(true);
  });

  it("räknar puder som föll nära noll som puder men inte torrt", () => {
    const day = dailySnow(
      withTemp(() => -1),
      STOCKHOLM,
    ).find((d) => d.date === "2025-02-11")!;
    expect(isPowderDay(day, POWDER_THRESHOLD_CM)).toBe(true);
    expect(isDryPowderDay(day, POWDER_THRESHOLD_CM)).toBe(false);
  });

  it("ger null utan temperatur, och ingen torr puderdag", () => {
    const day = dailySnow(series(START, 72, { 30: 15 }), STOCKHOLM).find(
      (d) => d.date === "2025-02-11",
    )!;
    expect(day.meanTempC).toBeNull();
    expect(day.snowTempC).toBeNull();
    expect(isDryPowderDay(day, POWDER_THRESHOLD_CM)).toBe(false);
  });

  it("hoppar över timmar som saknar temperatur", () => {
    const s = withTemp((i) => (i === 40 ? null : -4));
    const day = dailySnow(s, STOCKHOLM).find((d) => d.date === "2025-02-11")!;
    expect(day.meanTempC).toBe(-4);
    expect(day.complete).toBe(true);
  });
});

describe("weeklyAggregates", () => {
  /** Timserie för en hel säsong som skriptet hämtar den: från måndag v.40 − 2 dagar till söndag v.17, i UTC. */
  function seasonSeries(
    startYear: number,
    valuePerHour: (i: number) => number | null,
  ) {
    const { first, last } = seasonDateRange(startYear);
    const startMs = Date.parse(`${first}T00:00Z`) - 2 * 86_400_000;
    const endMs = Date.parse(`${last}T00:00Z`) + 86_400_000;
    const hours = (endMs - startMs) / 3_600_000;
    const startUtc = new Date(startMs).toISOString();
    return hourly(
      startUtc,
      Array.from({ length: hours }, (_, i) => valuePerHour(i)),
    );
  }

  it("ger 30 fullständiga veckor i säsongsordning som validerar", () => {
    const rows = weeklyAggregates(
      seasonSeries(2024, () => 0),
      STOCKHOLM,
      2024,
    );
    expect(rows.map((r) => r.week)).toEqual([
      40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 1, 2, 3, 4, 5, 6, 7,
      8, 9, 10, 11, 12, 13, 14, 15, 16, 17,
    ]);
    expect(rows.every((r) => r.complete && r.season === "2024/25")).toBe(true);
    expect(rows.every((r) => r.meanTempC === null)).toBe(true);
    for (const row of rows)
      expect(() => WeeklyAggregateSchema.parse(row)).not.toThrow();
  });

  it("slår ihop v.53 med v.52 (säsong 2020/21)", () => {
    const rows = weeklyAggregates(
      seasonSeries(2020, () => 1),
      STOCKHOLM,
      2020,
      20,
    );
    const week52 = rows.find((r) => r.week === 52);
    expect(week52).toMatchObject({
      powderDays: 14,
      totalCm: 14 * 24,
      max24hCm: 24,
    });
    expect(rows.find((r) => r.week === 51)?.powderDays).toBe(7);
  });

  it("räknar återblicken från v.39 för måndag v.40", () => {
    // 5 cm/h lokal 22–02 natten till måndag v.40 2024 (sommartid, UTC+2): index 44–47.
    // Fönstret som slutar 02:00 har 20 cm, och hälften föll på måndagen.
    const s = seasonSeries(2024, (i) => (i >= 44 && i <= 47 ? 5 : 0));
    const week40 = weeklyAggregates(s, STOCKHOLM, 2024).find(
      (r) => r.week === 40,
    );
    expect(week40).toMatchObject({ powderDays: 1, totalCm: 10 });
  });

  it("räknar inte en dump från söndag v.39 som puderdag på måndag v.40", () => {
    // 20 cm sista timmen före lokal midnatt till måndag (index 45). All snö föll under v.39.
    const s = seasonSeries(2024, (i) => (i === 45 ? 20 : 0));
    const week40 = weeklyAggregates(s, STOCKHOLM, 2024).find(
      (r) => r.week === 40,
    );
    expect(week40).toMatchObject({ powderDays: 0, totalCm: 0 });
  });

  it("markerar en vecka med lucka som ofullständig", () => {
    const s = seasonSeries(2024, (i) => (i === 24 * 30 ? null : 0)); // dag 30 i serien = v.44
    const rows = weeklyAggregates(s, STOCKHOLM, 2024);
    expect(rows.filter((r) => !r.complete).map((r) => r.week)).toEqual([44]);
  });

  it("markerar veckor som saknas i serien som ofullständiga", () => {
    const s = hourly("2024-09-28T00:00Z", Array<number>(24 * 20).fill(0));
    const rows = weeklyAggregates(s, STOCKHOLM, 2024);
    expect(rows.find((r) => r.week === 40)?.complete).toBe(true);
    expect(rows.find((r) => r.week === 17)?.complete).toBe(false);
  });

  it("ger veckans medeltemperatur och torra puderdagar", () => {
    // Index 45 är första timmen måndag v.40 lokal tid. 20 cm vid -10 °C, resten av säsongen -4 °C.
    const snow = seasonSeries(2024, (i) => (i === 50 ? 20 : 0));
    const s = {
      ...snow,
      temperatureC: snow.values.map((_, i) => (i === 50 ? -10 : -4)),
    };
    const rows = weeklyAggregates(s, STOCKHOLM, 2024);
    const week40 = rows.find((r) => r.week === 40)!;
    expect(week40).toMatchObject({ powderDays: 1, dryPowderDays: 1 });
    expect(week40.meanTempC).toBeCloseTo(-4 - 6 / (7 * 24), 2);
    expect(rows.find((r) => r.week === 41)).toMatchObject({
      dryPowderDays: 0,
      meanTempC: -4,
    });
  });
});
