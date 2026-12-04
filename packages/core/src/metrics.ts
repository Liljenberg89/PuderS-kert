import { SEASON_WEEKS, type SeasonCount, type SeasonWeek } from "./constants";
import type { Resort, ResortWeeklyFile, SeasonRow } from "./schemas";
import { seasonWeekIndex } from "./season";
import { makeWeekRange, weeksInRange, type WeekRange } from "./weekRange";

/** Pudersäkerhet: i `hits` av `seasons` bedömbara säsonger kom minst en puderdag. */
export interface Safety {
  hits: number;
  seasons: number;
  /** hits / seasons, eller null när ingen säsong kunde bedömas. */
  ratio: number | null;
}

/** Väder i ett vecka-intervall, räknat över de fullständiga säsongerna. */
export interface Weather {
  /** Median av intervallets medeltemperatur per säsong, i °C. null utan temperaturdata. */
  medianTempC: number | null;
  /** Andel av puderdagarna som var torrt puder (kallt snöfall). null utan puderdagar. */
  dryShare: number | null;
}

export interface RankedResort extends Weather {
  resort: Resort;
  safety: Safety;
  medianCm: number | null;
}

export interface WeekProfile extends Weather {
  week: SeasonWeek;
  safety: Safety;
  medianCm: number | null;
}

/** De n senaste säsongerna i filen, äldst först. */
export function recentSeasons(
  file: ResortWeeklyFile,
  count: SeasonCount,
): SeasonRow[] {
  return [...file.seasons]
    .sort((a, b) => a.season.localeCompare(b.season))
    .slice(-count);
}

/** Säsonger där alla veckor i intervallet har fullständig data, med veckornas kolumnindex. */
function completeSeasons(
  file: ResortWeeklyFile,
  range: WeekRange,
  count: SeasonCount,
) {
  const weeks = weeksInRange(range);
  const indexes = weeks.map(seasonWeekIndex);
  const seasons = recentSeasons(file, count).filter(
    (row) => !weeks.some((week) => row.incompleteWeeks.includes(week)),
  );
  return { seasons, indexes };
}

export function powderSafety(
  file: ResortWeeklyFile,
  range: WeekRange,
  count: SeasonCount,
): Safety {
  const { seasons, indexes } = completeSeasons(file, range, count);
  const hits = seasons.filter((row) =>
    indexes.some((i) => row.powderDays[i]! >= 1),
  ).length;
  return {
    hits,
    seasons: seasons.length,
    ratio: seasons.length > 0 ? hits / seasons.length : null,
  };
}

function median(values: readonly number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1
    ? sorted[mid]!
    : (sorted[mid - 1]! + sorted[mid]!) / 2;
}

/** Median av intervallets totala nysnö per fullständig säsong. */
export function medianTotalCm(
  file: ResortWeeklyFile,
  range: WeekRange,
  count: SeasonCount,
): number | null {
  const { seasons, indexes } = completeSeasons(file, range, count);
  return median(
    seasons.map((row) => indexes.reduce((sum, i) => sum + row.totalCm[i]!, 0)),
  );
}

/** Temperatur och torrt puder för intervallet. */
export function weather(
  file: ResortWeeklyFile,
  range: WeekRange,
  count: SeasonCount,
): Weather {
  const { seasons, indexes } = completeSeasons(file, range, count);
  const temps = seasons.flatMap((row) => {
    const values = indexes.flatMap((i) => {
      const value = row.meanTempC[i];
      return value === null || value === undefined ? [] : [value];
    });
    return values.length > 0
      ? [values.reduce((a, b) => a + b, 0) / values.length]
      : [];
  });
  let powder = 0;
  let dry = 0;
  for (const row of seasons)
    for (const i of indexes) {
      powder += row.powderDays[i]!;
      dry += row.dryPowderDays[i]!;
    }
  return {
    medianTempC: median(temps),
    dryShare: powder > 0 ? dry / powder : null,
  };
}

/** Fallande, med null sist. */
function compareDesc(a: number | null, b: number | null): number {
  if (a === b) return 0;
  if (a === null) return 1;
  if (b === null) return -1;
  return b - a;
}

const swedish = new Intl.Collator("sv");

/** Orter rankade på pudersäkerhet, sedan median-cm, sedan namn. */
export function rankResorts(
  items: readonly { resort: Resort; data: ResortWeeklyFile }[],
  range: WeekRange,
  count: SeasonCount,
): RankedResort[] {
  return items
    .map(({ resort, data }) => ({
      resort,
      safety: powderSafety(data, range, count),
      medianCm: medianTotalCm(data, range, count),
      ...weather(data, range, count),
    }))
    .sort(
      (a, b) =>
        compareDesc(a.safety.ratio, b.safety.ratio) ||
        compareDesc(a.medianCm, b.medianCm) ||
        swedish.compare(a.resort.name, b.resort.name),
    );
}

/** Pudersäkerhet och median för varje säsongsvecka. */
export function weeklyProfile(
  file: ResortWeeklyFile,
  count: SeasonCount,
): WeekProfile[] {
  return SEASON_WEEKS.map((week) => {
    const range = makeWeekRange(week, week)!;
    return {
      week,
      safety: powderSafety(file, range, count),
      medianCm: medianTotalCm(file, range, count),
      ...weather(file, range, count),
    };
  });
}

/** Bästa veckorna: högst ratio, sedan median-cm, sedan tidigast i säsongen. */
export function topWeeks(
  profile: readonly WeekProfile[],
  count = 3,
): WeekProfile[] {
  return profile
    .filter((p) => p.safety.ratio !== null)
    .sort(
      (a, b) =>
        compareDesc(a.safety.ratio, b.safety.ratio) ||
        compareDesc(a.medianCm, b.medianCm) ||
        seasonWeekIndex(a.week) - seasonWeekIndex(b.week),
    )
    .slice(0, count);
}
