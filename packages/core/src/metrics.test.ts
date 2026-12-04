import { describe, expect, it } from "vitest";
import {
  expandRows,
  getResort,
  makeWeekRange,
  medianTotalCm,
  powderSafety,
  rankResorts,
  recentSeasons,
  SEASON_WEEKS,
  toSeasonRow,
  topWeeks,
  weather,
  weeklyProfile,
  type ResortWeeklyFile,
  type SeasonRow,
  type WeekRange,
  type WeeklyAggregate,
} from "./index";
import {
  DatasetMetaSchema,
  ResortWeeklyFileSchema,
  SeasonRowSchema,
} from "./schemas";

type WeekSpec = Partial<
  Record<
    number,
    {
      powder?: number;
      dry?: number;
      total?: number;
      temp?: number | null;
      incomplete?: boolean;
    }
  >
>;

/** En säsongsrad där alla veckor är 0 utom de som anges. */
function seasonRow(season: string, weeks: WeekSpec = {}): SeasonRow {
  return {
    season,
    powderDays: SEASON_WEEKS.map((w) => weeks[w]?.powder ?? 0),
    dryPowderDays: SEASON_WEEKS.map((w) => weeks[w]?.dry ?? 0),
    max24hCm: SEASON_WEEKS.map((w) => ((weeks[w]?.powder ?? 0) > 0 ? 20 : 0)),
    totalCm: SEASON_WEEKS.map((w) => weeks[w]?.total ?? 0),
    meanTempC: SEASON_WEEKS.map((w) => {
      const temp = weeks[w]?.temp;
      return temp === undefined ? -5 : temp;
    }),
    incompleteWeeks: SEASON_WEEKS.filter((w) => weeks[w]?.incomplete),
  };
}

function file(resortId: string, seasons: SeasonRow[]): ResortWeeklyFile {
  return {
    formatVersion: 2,
    resortId,
    measuredAt: {
      lat: 63,
      lon: 13,
      elevation: 827,
      gridElevation: 800,
      timeZone: "Europe/Stockholm",
    },
    weeks: [...SEASON_WEEKS],
    seasons,
  };
}

function range(start: number, end = start): WeekRange {
  const r = makeWeekRange(start, end);
  if (!r) throw new Error("ogiltigt intervall");
  return r;
}

/** n säsonger från 2006/07 och framåt. */
function labels(n: number): string[] {
  return Array.from({ length: n }, (_, i) => {
    const y = 2006 + i;
    return `${y}/${String((y + 1) % 100).padStart(2, "0")}`;
  });
}

describe("scheman för dataformat v1", () => {
  it("godkänner en giltig fil", () => {
    expect(
      ResortWeeklyFileSchema.safeParse(file("are", [seasonRow("2024/25")]))
        .success,
    ).toBe(true);
  });

  it("avvisar fel formatVersion, fel veckor och felaktig radlängd", () => {
    const valid = file("are", [seasonRow("2024/25")]);
    expect(
      ResortWeeklyFileSchema.safeParse({ ...valid, formatVersion: 1 }).success,
    ).toBe(false);
    expect(
      ResortWeeklyFileSchema.safeParse({
        ...valid,
        weeks: [...SEASON_WEEKS].reverse(),
      }).success,
    ).toBe(false);
    const short = { ...seasonRow("2024/25"), totalCm: [1, 2, 3] };
    expect(SeasonRowSchema.safeParse(short).success).toBe(false);
  });

  it("avvisar fler torra puderdagar än puderdagar", () => {
    const row = seasonRow("2024/25", { 8: { powder: 1, dry: 2 } });
    expect(SeasonRowSchema.safeParse(row).success).toBe(false);
  });

  it("avvisar säsonger som inte är sorterade och unika", () => {
    const rows = [seasonRow("2024/25"), seasonRow("2023/24")];
    expect(ResortWeeklyFileSchema.safeParse(file("are", rows)).success).toBe(
      false,
    );
  });

  it("validerar metadata", () => {
    const meta = {
      formatVersion: 2,
      generatedAt: "2026-12-05T10:12:00Z",
      powderThresholdCm: 15,
      seasons: ["2024/25", "2025/26"],
      source: {
        provider: "Open-Meteo",
        endpoint: "https://archive-api.open-meteo.com/v1/archive",
        model: "era5",
        variable: "snowfall",
        unit: "cm",
        license: "CC BY 4.0",
        attributionUrl: "https://open-meteo.com/",
      },
      elevationRule: "round((baseElevation + topElevation) / 2)",
    };
    expect(DatasetMetaSchema.safeParse(meta).success).toBe(true);
    expect(
      DatasetMetaSchema.safeParse({ ...meta, generatedAt: "igår" }).success,
    ).toBe(false);
  });
});

describe("weather", () => {
  const range = makeWeekRange(8, 9)!;

  it("ger medianen av intervallets medeltemperatur per säsong", () => {
    const data = file("are", [
      seasonRow("2022/23", { 8: { temp: -10 }, 9: { temp: -6 } }),
      seasonRow("2023/24", { 8: { temp: -2 }, 9: { temp: -2 } }),
      seasonRow("2024/25", { 8: { temp: -12 }, 9: { temp: null } }),
    ]);
    // Säsongernas medel: -8, -2 och -12 (null räknas inte). Medianen är -8.
    expect(weather(data, range, 5).medianTempC).toBe(-8);
  });

  it("ger andelen puderdagar som var torra", () => {
    const data = file("are", [
      seasonRow("2023/24", { 8: { powder: 2, dry: 1 } }),
      seasonRow("2024/25", { 9: { powder: 2, dry: 2 } }),
    ]);
    expect(weather(data, range, 5).dryShare).toBe(0.75);
  });

  it("ger null utan puderdagar och utan temperatur", () => {
    const data = file("are", [
      seasonRow("2024/25", { 8: { temp: null }, 9: { temp: null } }),
    ]);
    expect(weather(data, range, 5)).toEqual({
      medianTempC: null,
      dryShare: null,
    });
  });

  it("räknar inte säsonger med luckor i intervallet", () => {
    const data = file("are", [
      seasonRow("2023/24", { 8: { powder: 1, dry: 0, temp: -1 } }),
      seasonRow("2024/25", {
        8: { powder: 1, dry: 1, temp: -20, incomplete: true },
      }),
    ]);
    expect(weather(data, range, 5)).toEqual({ medianTempC: -3, dryShare: 0 });
  });
});

describe("toSeasonRow och expandRows", () => {
  const rows: WeeklyAggregate[] = SEASON_WEEKS.map((week, i) => ({
    season: "2024/25",
    week,
    powderDays: i % 3,
    dryPowderDays: i % 2 === 0 ? i % 3 : 0,
    max24hCm: i * 2,
    totalCm: i * 5,
    meanTempC: week === 48 ? null : 0 - i,
    complete: week !== 47,
  }));

  it("är varandras inverser", () => {
    const row = toSeasonRow(rows);
    expect(row.incompleteWeeks).toEqual([47]);
    expect(expandRows(file("are", [row]))).toEqual(rows);
  });

  it("avrundar cm till heltal", () => {
    const decimals = rows.map((r) => ({
      ...r,
      totalCm: r.totalCm + 0.4,
      max24hCm: r.max24hCm + 0.6,
    }));
    const row = toSeasonRow(decimals);
    expect(row.totalCm[1]).toBe(5);
    expect(row.max24hCm[1]).toBe(3);
  });

  it("kräver 30 veckor i säsongsordning från samma säsong", () => {
    expect(() => toSeasonRow(rows.slice(1))).toThrow();
    expect(() => toSeasonRow([...rows].reverse())).toThrow();
    expect(() =>
      toSeasonRow(
        rows.map((r, i) => (i === 5 ? { ...r, season: "2023/24" } : r)),
      ),
    ).toThrow();
  });
});

describe("recentSeasons", () => {
  it("ger de n senaste säsongerna i ordning", () => {
    const f = file(
      "are",
      labels(20).map((s) => seasonRow(s)),
    );
    expect(recentSeasons(f, 5).map((r) => r.season)).toEqual(
      labels(20).slice(15),
    );
  });

  it("ger alla när perioden är längre än datan", () => {
    const f = file(
      "are",
      labels(3).map((s) => seasonRow(s)),
    );
    expect(recentSeasons(f, 10)).toHaveLength(3);
  });
});

describe("powderSafety", () => {
  it("räknar säsonger med minst en puderdag i intervallet", () => {
    const seasons = labels(10).map((s, i) =>
      seasonRow(s, i < 7 ? { 8: { powder: 2 } } : {}),
    );
    expect(powderSafety(file("are", seasons), range(8), 10)).toEqual({
      hits: 7,
      seasons: 10,
      ratio: 0.7,
    });
  });

  it("utesluter säsonger där en vecka i intervallet är ofullständig", () => {
    const seasons = labels(10).map((s, i) =>
      seasonRow(
        s,
        i === 0 ? { 9: { powder: 1, incomplete: true } } : { 9: { powder: 1 } },
      ),
    );
    expect(powderSafety(file("are", seasons), range(8, 9), 10)).toEqual({
      hits: 9,
      seasons: 9,
      ratio: 1,
    });
  });

  it("hanterar intervall över årsskiftet", () => {
    const seasons = labels(4).map((s, i) =>
      seasonRow(s, i === 0 ? { 1: { powder: 1 } } : { 50: { powder: 1 } }),
    );
    expect(powderSafety(file("are", seasons), range(51, 2), 10)).toMatchObject({
      hits: 1,
      seasons: 4,
    });
  });

  it("ger ratio null när ingen säsong kan bedömas", () => {
    const seasons = labels(2).map((s) =>
      seasonRow(s, { 8: { incomplete: true } }),
    );
    expect(powderSafety(file("are", seasons), range(8), 10)).toEqual({
      hits: 0,
      seasons: 0,
      ratio: null,
    });
  });

  it("använder bara de senaste n säsongerna", () => {
    const seasons = labels(10).map((s, i) =>
      seasonRow(s, i >= 5 ? { 8: { powder: 1 } } : {}),
    );
    expect(powderSafety(file("are", seasons), range(8), 5)).toMatchObject({
      hits: 5,
      seasons: 5,
    });
  });
});

describe("medianTotalCm", () => {
  it("är medianen av intervallets summa per fullständig säsong", () => {
    const totals = [10, 40, 20, 30, 100];
    const seasons = labels(5).map((s, i) =>
      seasonRow(s, { 8: { total: totals[i]! }, 9: { total: 1 } }),
    );
    expect(medianTotalCm(file("are", seasons), range(8, 9), 10)).toBe(31);
  });

  it("tar snittet av de två mittersta vid jämnt antal", () => {
    const seasons = labels(4).map((s, i) =>
      seasonRow(s, { 8: { total: [10, 20, 30, 40][i]! } }),
    );
    expect(medianTotalCm(file("are", seasons), range(8), 10)).toBe(25);
  });

  it("ger null utan fullständiga säsonger", () => {
    const seasons = [seasonRow("2024/25", { 8: { incomplete: true } })];
    expect(medianTotalCm(file("are", seasons), range(8), 10)).toBeNull();
  });
});

describe("rankResorts", () => {
  const resort = (id: string) => {
    const r = getResort(id);
    if (!r) throw new Error(`saknar ${id}`);
    return r;
  };
  const withHits = (id: string, hits: number, total: number) =>
    ({
      resort: resort(id),
      data: file(
        id,
        labels(10).map((s, i) =>
          seasonRow(s, { 8: { powder: i < hits ? 1 : 0, total } }),
        ),
      ),
    }) as const;

  it("sorterar på pudersäkerhet, sedan median-cm, sedan namn", () => {
    const ranked = rankResorts(
      [
        withHits("salen", 3, 10),
        withHits("are", 7, 10),
        withHits("chamonix", 7, 50),
        withHits("idre-fjall", 3, 10),
      ],
      range(8),
      10,
    );
    expect(ranked.map((r) => r.resort.id)).toEqual([
      "chamonix",
      "are",
      "idre-fjall",
      "salen",
    ]);
  });

  it("lägger orter utan bedömbara säsonger sist", () => {
    const unknown = {
      resort: resort("are"),
      data: file("are", [seasonRow("2024/25", { 8: { incomplete: true } })]),
    };
    const ranked = rankResorts(
      [unknown, withHits("salen", 1, 0)],
      range(8),
      10,
    );
    expect(ranked.map((r) => r.resort.id)).toEqual(["salen", "are"]);
  });
});

describe("weeklyProfile och topWeeks", () => {
  const seasons = labels(10).map((s, i) =>
    seasonRow(s, {
      2: { powder: i < 8 ? 1 : 0, total: 30 },
      8: { powder: i < 8 ? 1 : 0, total: 60 },
      12: { powder: i < 5 ? 1 : 0 },
      45: { powder: 1, incomplete: true },
    }),
  );
  const profile = weeklyProfile(file("are", seasons), 10);

  it("ger en rad per säsongsvecka", () => {
    expect(profile.map((p) => p.week)).toEqual([...SEASON_WEEKS]);
    expect(profile.find((p) => p.week === 45)?.safety.ratio).toBeNull();
  });

  it("väljer bästa veckorna på ratio, sedan median, sedan säsongsordning", () => {
    expect(topWeeks(profile).map((p) => p.week)).toEqual([8, 2, 12]);
    expect(topWeeks(profile, 1).map((p) => p.week)).toEqual([8]);
  });
});
