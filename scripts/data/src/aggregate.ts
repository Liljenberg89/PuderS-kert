import {
  DATA_FORMAT_VERSION,
  measurementElevation,
  SEASON_WEEKS,
  timeZoneOf,
  toSeasonRow,
  weeklyAggregates,
  type Resort,
  type ResortWeeklyFile,
  type SeasonStartYear,
} from "@pudersakert/core";
import { toHourlySnowfall, type OpenMeteoArchiveResponse } from "./openMeteo";

export interface SeasonInput {
  startYear: SeasonStartYear;
  response: OpenMeteoArchiveResponse;
}

/** En orts veckoaggregat i aktuellt format, från validerade svar. Säsongerna sorteras. */
export function aggregateResort(
  resort: Resort,
  seasons: readonly SeasonInput[],
  thresholdCm: number,
): ResortWeeklyFile {
  const sorted = [...seasons].sort((a, b) => a.startYear - b.startYear);
  const first = sorted[0];
  if (!first) throw new Error(`Inga säsonger att aggregera för ${resort.id}`);
  const timeZone = timeZoneOf(resort);
  return {
    formatVersion: DATA_FORMAT_VERSION,
    resortId: resort.id,
    measuredAt: {
      lat: resort.lat,
      lon: resort.lon,
      elevation: measurementElevation(resort),
      gridElevation: first.response.elevation,
      timeZone,
    },
    weeks: [...SEASON_WEEKS],
    seasons: sorted.map(({ startYear, response }) =>
      toSeasonRow(weeklyAggregates(toHourlySnowfall(response), timeZone, startYear, thresholdCm)),
    ),
  };
}
