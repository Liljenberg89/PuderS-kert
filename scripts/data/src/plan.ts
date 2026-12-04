import {
  addDays,
  lastCompletedSeason,
  measurementElevation,
  seasonDateRange,
  type IsoDate,
  type Resort,
  type SeasonStartYear,
} from "@pudersakert/core";
import { HOURLY_VARIABLES, LEAD_DAYS, type SeasonRequest } from "./openMeteo";

export interface Job {
  resortId: string;
  request: SeasonRequest;
  /** Uppskattad vikt hos Open-Meteo (antal "anrop" som räknas mot gränserna). */
  weight: number;
}

/** De `count` senaste avslutade säsongerna, äldst först. */
export function targetSeasons(today: IsoDate, count: number): SeasonStartYear[] {
  const last = lastCompletedSeason(today);
  return Array.from({ length: count }, (_, i) => last - count + 1 + i);
}

/**
 * Open-Meteos viktning, härledd ur prissidan: fler än 10 variabler eller mer än 14 dagar
 * per plats räknas som flera anrop, med 14 dagar som golv. Formeln är inte exakt dokumenterad.
 */
export function estimateWeight(days: number, variables = 1, models = 1): number {
  return Math.max(1, (variables * models) / 10) * Math.max(1, days / 14);
}

function daysInclusive(from: IsoDate, to: IsoDate): number {
  return (Date.parse(to) - Date.parse(from)) / 86_400_000 + 1;
}

/** Ett jobb per ort och säsong. */
export function planJobs(
  resorts: readonly Resort[],
  seasons: readonly SeasonStartYear[],
  model: string,
): Job[] {
  return resorts.flatMap((resort) =>
    seasons.map((startYear) => {
      const { first, last } = seasonDateRange(startYear);
      return {
        resortId: resort.id,
        request: {
          lat: resort.lat,
          lon: resort.lon,
          elevation: measurementElevation(resort),
          model,
          startYear,
        },
        weight: estimateWeight(daysInclusive(addDays(first, -LEAD_DAYS), last), HOURLY_VARIABLES.length),
      };
    }),
  );
}
