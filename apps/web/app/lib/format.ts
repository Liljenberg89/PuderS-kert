import {
  addDays,
  CHANCE_LEVELS,
  weekDates,
  type ChanceLevel,
  type IsoDate,
  type Safety,
  type SeasonStartYear,
  type SeasonWeek,
  type WeekRange,
} from "@pudersakert/core";

/** "v.8" eller "v.51–2". */
export function formatWeeks(range: WeekRange): string {
  return range.start === range.end
    ? `v.${range.start}`
    : `v.${range.start}–${range.end}`;
}

/**
 * Vintrar med puder: "9 av 10 vintrar". `form` "count" ger "9 av 10" (när rubriken redan säger
 * "vintrar") och "short" ger "9/10" (smal tabell med jämförelse).
 */
export function formatSafety(
  safety: Safety,
  form: "full" | "count" | "short" = "full",
): string {
  if (safety.ratio === null) return "Data saknas";
  if (form === "short") return `${safety.hits}/${safety.seasons}`;
  if (form === "count") return `${safety.hits} av ${safety.seasons}`;
  return `${safety.hits} av ${safety.seasons} ${safety.seasons === 1 ? "vinter" : "vintrar"}`;
}

export function formatCm(cm: number | null): string {
  return cm === null ? "–" : `${Math.round(cm)} cm`;
}

/** "45 %" (procent med hårt mellanslag, svensk stil). */
export function formatPercent(ratio: number): string {
  return `${Math.round(ratio * 100)}\u00a0%`;
}

/**
 * Gränserna för en chansnivå i procent, från CHANCE_LEVELS: "45 % eller mer", "30–44 %",
 * "under 10 %".
 */
export function formatChanceLimits(level: ChanceLevel): string {
  const index = CHANCE_LEVELS.indexOf(level);
  const above = CHANCE_LEVELS[index - 1];
  if (!above) return `${formatPercent(level.min)} eller mer`;
  if (level.min === 0) return `under ${formatPercent(above.min)}`;
  const upper = Math.round(above.min * 100) - 1;
  return `${Math.round(level.min * 100)}–${upper}\u00a0%`;
}

/** "Narvik", "Narvik och Åre", "Narvik, Åre och Sälen". */
export function formatList(items: readonly string[]): string {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} och ${items.at(-1)}`;
}

const MONTHS_SHORT = [
  "jan",
  "feb",
  "mar",
  "apr",
  "maj",
  "jun",
  "jul",
  "aug",
  "sep",
  "okt",
  "nov",
  "dec",
] as const;

const MONTHS_LONG = [
  "januari",
  "februari",
  "mars",
  "april",
  "maj",
  "juni",
  "juli",
  "augusti",
  "september",
  "oktober",
  "november",
  "december",
] as const;

function dateParts(date: IsoDate): { month: number; day: number } {
  return {
    month: Number(date.slice(5, 7)) - 1,
    day: Number(date.slice(8, 10)),
  };
}

/** Kort månadsnamn för ett datum: "feb". */
export function shortMonth(date: IsoDate): string {
  return MONTHS_SHORT[dateParts(date).month]!;
}

/** "22–28 feb", eller "23 feb–1 mar" när spannet går över ett månadsskifte. */
export function formatDateSpan(first: IsoDate, last: IsoDate): string {
  const a = dateParts(first);
  const b = dateParts(last);
  return a.month === b.month
    ? `${a.day}–${b.day} ${MONTHS_SHORT[b.month]}`
    : `${a.day} ${MONTHS_SHORT[a.month]}–${b.day} ${MONTHS_SHORT[b.month]}`;
}

/** Datum för veckorna, måndag i första till söndag i sista: "16 feb–8 mar". */
export function formatRangeDates(
  season: SeasonStartYear,
  range: WeekRange,
): string {
  return formatDateSpan(
    weekDates(season, range.start).first,
    weekDates(season, range.end).last,
  );
}

/** Alternativ i veckoväljaren: "v.8 · 16–22 feb". */
export function formatWeekOption(
  season: SeasonStartYear,
  week: SeasonWeek,
): string {
  return `v.${week} · ${formatRangeDates(season, { start: week, end: week })}`;
}

/** Veckor med datum i parentes: "v.8 (16–22 feb)". */
export function formatWeeksWithDates(
  season: SeasonStartYear,
  range: WeekRange,
): string {
  return `${formatWeeks(range)} (${formatRangeDates(season, range)})`;
}

type MonthPart = "början" | "mitten" | "slutet";

function monthPart(day: number): MonthPart {
  if (day <= 10) return "början";
  if (day <= 20) return "mitten";
  return "slutet";
}

/**
 * Ungefärlig tid på året i ord, för löptext. En eller två veckor beskrivs med mitten av spannet
 * ("början av januari", "mitten av mars"). Längre intervall med början och slut ("januari",
 * "slutet av januari–mitten av februari"), där varje vecka räknas till sin torsdag.
 */
export function formatSeasonTime(
  season: SeasonStartYear,
  range: WeekRange,
): string {
  const first = weekDates(season, range.start).first;
  const last = weekDates(season, range.end).last;
  const days = Math.round((Date.parse(last) - Date.parse(first)) / 86_400_000);
  if (days < 14) {
    const mid = dateParts(addDays(first, Math.floor(days / 2)));
    return `${monthPart(mid.day)} av ${MONTHS_LONG[mid.month]}`;
  }
  const a = dateParts(addDays(first, 3));
  const b = dateParts(addDays(last, -3));
  const partA = monthPart(a.day);
  const partB = monthPart(b.day);
  const monthA = MONTHS_LONG[a.month]!;
  const monthB = MONTHS_LONG[b.month]!;
  const whole = partA === "början" && partB === "slutet";
  if (a.month === b.month) {
    if (whole) return monthA;
    return partA === partB
      ? `${partA} av ${monthA}`
      : `${partA}–${partB} av ${monthA}`;
  }
  if (whole) return `${monthA}–${monthB}`;
  return `${partA} av ${monthA}–${partB} av ${monthB}`;
}

/** Om-sidans avsnitt "Så läser du siffrorna", som startsidan och ortsidan länkar till. */
export const ABOUT_NUMBERS_ID = "sa-laser-du-siffrorna";
export const ABOUT_NUMBERS_PATH = `/om#${ABOUT_NUMBERS_ID}`;
