import { FALLBACK_WEEK, SEASON_WEEKS, type SeasonWeek } from "./constants";
import { addDays, seasonOf, seasonWeekIndex, type IsoDate } from "./season";

/** Ett intervall av säsongsveckor där start kommer före eller är lika med slut i säsongsordning. */
export interface WeekRange {
  readonly start: SeasonWeek;
  readonly end: SeasonWeek;
}

export function isSeasonWeek(value: number): value is SeasonWeek {
  return (SEASON_WEEKS as readonly number[]).includes(value);
}

export function makeWeekRange(start: number, end: number): WeekRange | null {
  if (!isSeasonWeek(start) || !isSeasonWeek(end)) return null;
  if (seasonWeekIndex(start) > seasonWeekIndex(end)) return null;
  return { start, end };
}

/** Tolkar URL-värdet "8", "8-9" eller "51-2". Ger null för allt annat. */
export function parseWeekRange(param: string | null): WeekRange | null {
  const match = param ? /^(\d{1,2})(?:-(\d{1,2}))?$/.exec(param) : null;
  if (!match) return null;
  const start = Number(match[1]);
  const end = match[2] === undefined ? start : Number(match[2]);
  return makeWeekRange(start, end);
}

/** URL-värdet för ett intervall. Inversen av parseWeekRange. */
export function formatWeekRange(range: WeekRange): string {
  return range.start === range.end
    ? String(range.start)
    : `${range.start}-${range.end}`;
}

export function weeksInRange(range: WeekRange): SeasonWeek[] {
  return SEASON_WEEKS.slice(
    seasonWeekIndex(range.start),
    seasonWeekIndex(range.end) + 1,
  );
}

/** Nästa vecka om den ligger inom säsongen, annars FALLBACK_WEEK. */
export function defaultWeek(today: IsoDate): SeasonWeek {
  return seasonOf(addDays(today, 7))?.week ?? FALLBACK_WEEK;
}
