import { SEASON_WEEKS, type SeasonWeek } from "./constants";

/** Kalenderdatum "YYYY-MM-DD". Alltid ett lokalt datum för orten, aldrig en tidpunkt. */
export type IsoDate = string;

/** Säsongens startår: 2024 betyder säsongen "2024/25". */
export type SeasonStartYear = number;

const DAY_MS = 86_400_000;

/** Dagar en säsong räknas som pågående efter söndag v.17 (ERA5 har ca 5 dagars fördröjning). */
const COMPLETION_DELAY_DAYS = 7;

function parseIsoDate(date: IsoDate): number {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (!match) throw new Error(`Ogiltigt datum: ${date}`);
  return Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
}

function formatIsoDate(ms: number): IsoDate {
  return new Date(ms).toISOString().slice(0, 10);
}

/** Lägger till dagar till ett datum. */
export function addDays(date: IsoDate, days: number): IsoDate {
  return formatIsoDate(parseIsoDate(date) + days * DAY_MS);
}

/** ISO 8601-vecka och ISO-år för ett datum. */
export function isoWeekOf(date: IsoDate): { isoYear: number; week: number } {
  const ms = parseIsoDate(date);
  const weekday = new Date(ms).getUTCDay() || 7; // måndag = 1, söndag = 7
  const thursday = ms + (4 - weekday) * DAY_MS; // veckans torsdag avgör ISO-året
  const isoYear = new Date(thursday).getUTCFullYear();
  const week =
    Math.floor((thursday - Date.UTC(isoYear, 0, 1)) / DAY_MS / 7) + 1;
  return { isoYear, week };
}

/** Måndagen i en ISO-vecka. */
function mondayOfIsoWeek(isoYear: number, week: number): number {
  const jan4 = Date.UTC(isoYear, 0, 4);
  const jan4Weekday = new Date(jan4).getUTCDay() || 7;
  return jan4 - (jan4Weekday - 1) * DAY_MS + (week - 1) * 7 * DAY_MS;
}

/** Säsong och säsongsvecka för ett datum, eller null utanför v.40–17. Vecka 53 räknas som 52. */
export function seasonOf(
  date: IsoDate,
): { startYear: SeasonStartYear; week: SeasonWeek } | null {
  const { isoYear, week } = isoWeekOf(date);
  if (week >= 40)
    return { startYear: isoYear, week: Math.min(week, 52) as SeasonWeek };
  if (week <= 17) return { startYear: isoYear - 1, week: week as SeasonWeek };
  return null;
}

export function seasonLabel(startYear: SeasonStartYear): string {
  return `${startYear}/${String((startYear + 1) % 100).padStart(2, "0")}`;
}

export function parseSeasonLabel(label: string): SeasonStartYear | null {
  const match = /^(\d{4})\/(\d{2})$/.exec(label);
  if (!match) return null;
  const startYear = Number(match[1]);
  return seasonLabel(startYear) === label ? startYear : null;
}

/** Säsongens första (måndag v.40) och sista (söndag v.17) datum. */
export function seasonDateRange(startYear: SeasonStartYear): {
  first: IsoDate;
  last: IsoDate;
} {
  return {
    first: formatIsoDate(mondayOfIsoWeek(startYear, 40)),
    last: formatIsoDate(mondayOfIsoWeek(startYear + 1, 17) + 6 * DAY_MS),
  };
}

/** Måndag och söndag för en säsongsvecka i säsongen som börjar startYear. */
export function weekDates(
  startYear: SeasonStartYear,
  week: SeasonWeek,
): { first: IsoDate; last: IsoDate } {
  const isoYear = week >= 40 ? startYear : startYear + 1;
  const monday = mondayOfIsoWeek(isoYear, week);
  return {
    first: formatIsoDate(monday),
    last: formatIsoDate(monday + 6 * DAY_MS),
  };
}

/** Senaste säsong som är avslutad: när det gått 7 dagar efter söndag v.17. */
export function lastCompletedSeason(today: IsoDate): SeasonStartYear {
  const candidate = new Date(parseIsoDate(today)).getUTCFullYear() - 1;
  const completedOn = addDays(
    seasonDateRange(candidate).last,
    COMPLETION_DELAY_DAYS,
  );
  return today >= completedOn ? candidate : candidate - 1;
}

/** Plats (0–29) i säsongsordning. */
export function seasonWeekIndex(week: SeasonWeek): number {
  return SEASON_WEEKS.indexOf(week);
}
