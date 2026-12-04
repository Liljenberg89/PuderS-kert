import {
  recentSeasons,
  seasonWeekIndex,
  weeksInRange,
  type ResortWeeklyFile,
  type SeasonCount,
  type WeekRange,
} from "@pudersakert/core";

/** En vinter i årsstapeln: säsongsetikett ("2019/20") och om veckorna gav minst en puderdag. */
export interface WinterOutcome {
  season: string;
  powder: boolean;
}

/**
 * Vinter för vinter, äldst först, för årsstapelns segment och etiketter. Samma urval som
 * `powderSafety` i core: bara vintrar där alla veckor i intervallet har fullständig data.
 * Bara presentation: antalet `powder` är alltid lika med `powderSafety(...).hits`.
 */
export function winterHistory(
  file: ResortWeeklyFile,
  range: WeekRange,
  count: SeasonCount,
): WinterOutcome[] {
  const weeks = weeksInRange(range);
  const indexes = weeks.map(seasonWeekIndex);
  return recentSeasons(file, count)
    .filter((row) => !weeks.some((week) => row.incompleteWeeks.includes(week)))
    .map((row) => ({
      season: row.season,
      powder: indexes.some((i) => (row.powderDays[i] ?? 0) >= 1),
    }));
}
