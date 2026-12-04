import { SEASON_WEEKS } from "./constants";
import type { ResortWeeklyFile, SeasonRow, WeeklyAggregate } from "./schemas";

/** Packar en säsongs 30 veckoaggregat till kolumnformat. cm avrundas till heltal. */
export function toSeasonRow(rows: readonly WeeklyAggregate[]): SeasonRow {
  const season = rows[0]?.season;
  const valid =
    season !== undefined &&
    rows.length === SEASON_WEEKS.length &&
    rows.every(
      (row, i) => row.week === SEASON_WEEKS[i] && row.season === season,
    );
  if (!valid)
    throw new Error(
      "toSeasonRow kräver 30 veckor i säsongsordning från samma säsong",
    );
  return {
    season,
    powderDays: rows.map((row) => row.powderDays),
    dryPowderDays: rows.map((row) => row.dryPowderDays),
    max24hCm: rows.map((row) => Math.round(row.max24hCm)),
    totalCm: rows.map((row) => Math.round(row.totalCm)),
    meanTempC: rows.map((row) =>
      row.meanTempC === null ? null : Math.round(row.meanTempC) || 0,
    ),
    incompleteWeeks: rows.filter((row) => !row.complete).map((row) => row.week),
  };
}

/** Packar upp en orts fil till veckoaggregat. Inversen av toSeasonRow för heltalsvärden. */
export function expandRows(file: ResortWeeklyFile): WeeklyAggregate[] {
  return file.seasons.flatMap((row) =>
    SEASON_WEEKS.map((week, i) => ({
      season: row.season,
      week,
      powderDays: row.powderDays[i]!,
      dryPowderDays: row.dryPowderDays[i]!,
      max24hCm: row.max24hCm[i]!,
      totalCm: row.totalCm[i]!,
      meanTempC: row.meanTempC[i]!,
      complete: !row.incompleteWeeks.includes(week),
    })),
  );
}
