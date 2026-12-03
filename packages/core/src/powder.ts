import {
  POWDER_THRESHOLD_CM,
  SEASON_WEEKS,
  type SeasonWeek,
} from "./constants";
import type { WeeklyAggregate } from "./schemas";
import {
  addDays,
  seasonDateRange,
  seasonLabel,
  seasonOf,
  seasonWeekIndex,
  type IsoDate,
  type SeasonStartYear,
} from "./season";

const HOUR_S = 3600;
const WINDOW_HOURS = 24;

/**
 * Snöfall per timme. `values[i]` är snöfallet i cm under timmen som slutar vid
 * `firstHourEndUtc + i * 3600` (unix-sekunder), alltså Open-Meteos "föregående timme".
 */
export interface HourlySnowfall {
  firstHourEndUtc: number;
  values: readonly (number | null)[];
}

export interface DailySnow {
  date: IsoDate;
  /**
   * Största snöfallet under 24 timmar i följd bland fönster som slutar detta dygn och där
   * minst hälften av snön föll detta dygn. null om inget fönster kunde bedömas.
   */
  max24hCm: number | null;
  totalCm: number;
  /** false om timdata saknas för dygnet eller för något av dess fönster. */
  complete: boolean;
}

/** Avrundar till hundradelar, så att flyttalsfel i summor inte avgör gränsfall. */
function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

const dateFormatters = new Map<string, Intl.DateTimeFormat>();

/** Lokalt kalenderdatum för en tidpunkt (unix-sekunder) i en IANA-tidszon. */
function localDate(unixSeconds: number, timeZone: string): IsoDate {
  let formatter = dateFormatters.get(timeZone);
  if (!formatter) {
    // en-CA formaterar som YYYY-MM-DD.
    formatter = new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });
    dateFormatters.set(timeZone, formatter);
  }
  return formatter.format(unixSeconds * 1000);
}

interface DayState {
  max: number | null;
  total: number;
  gap: boolean;
}

/**
 * Snö per lokalt dygn.
 *
 * Varje fönster om 24 timmar hör till dygnet då det slutar. Ett fönster räknas bara för det
 * dygnet om minst hälften av fönstrets snö föll samma dygn. Annars skulle en dump räknas
 * både samma dag och nästa morgon. Seriens första och sista dygn är alltid ofullständiga,
 * eftersom de saknar timmar eller återblick.
 */
export function dailySnow(
  series: HourlySnowfall,
  timeZone: string,
): DailySnow[] {
  const { values, firstHourEndUtc } = series;
  // Dygnet en timme hör till avgörs av timmens början: (slut − 1 h).
  const slotDates = values.map((_, i) =>
    localDate(firstHourEndUtc + (i - 1) * HOUR_S, timeZone),
  );
  const days = new Map<IsoDate, DayState>();

  values.forEach((value, i) => {
    const date = slotDates[i]!;
    let day = days.get(date);
    if (!day) {
      day = { max: null, total: 0, gap: false };
      days.set(date, day);
    }
    if (value === null) day.gap = true;
    else day.total += value;

    if (i < WINDOW_HOURS - 1) {
      day.gap = true; // för lite återblick för att bedöma fönstret
      return;
    }
    let sum = 0;
    let own = 0;
    for (let j = i - WINDOW_HOURS + 1; j <= i; j++) {
      const slot = values[j];
      if (slot === null || slot === undefined) {
        day.gap = true;
        return;
      }
      sum += slot;
      if (slotDates[j] === date) own += slot;
    }
    const windowSum = round2(sum);
    if (round2(own) * 2 >= windowSum)
      day.max = Math.max(day.max ?? 0, windowSum);
  });

  const dates = [...days.keys()];
  return dates.map((date, index) => {
    const day = days.get(date)!;
    const isEdge = index === 0 || index === dates.length - 1;
    return {
      date,
      max24hCm: day.max,
      totalCm: round2(day.total),
      complete: !day.gap && !isEdge,
    };
  });
}

export function isPowderDay(day: DailySnow, thresholdCm: number): boolean {
  return day.max24hCm !== null && day.max24hCm >= thresholdCm;
}

/** Veckoaggregat för en säsong: 30 rader i säsongsordning. Vecka 53 räknas in i vecka 52. */
export function weeklyAggregates(
  series: HourlySnowfall,
  timeZone: string,
  startYear: SeasonStartYear,
  thresholdCm: number = POWDER_THRESHOLD_CM,
): WeeklyAggregate[] {
  const days = new Map(
    dailySnow(series, timeZone).map((day) => [day.date, day]),
  );
  const season = seasonLabel(startYear);
  const rows: WeeklyAggregate[] = SEASON_WEEKS.map((week: SeasonWeek) => ({
    season,
    week,
    powderDays: 0,
    max24hCm: 0,
    totalCm: 0,
    complete: true,
  }));

  const { first, last } = seasonDateRange(startYear);
  for (let date = first; date <= last; date = addDays(date, 1)) {
    const position = seasonOf(date);
    if (!position || position.startYear !== startYear) continue;
    const row = rows[seasonWeekIndex(position.week)]!;
    const day = days.get(date);
    if (!day) {
      row.complete = false;
      continue;
    }
    if (isPowderDay(day, thresholdCm)) row.powderDays += 1;
    row.max24hCm = Math.max(row.max24hCm, day.max24hCm ?? 0);
    row.totalCm = round2(row.totalCm + day.totalCm);
    if (!day.complete) row.complete = false;
  }
  return rows;
}
