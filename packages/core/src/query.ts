import {
  COUNTRIES,
  DEFAULT_SEASON_COUNT,
  SEASON_COUNTS,
  type Country,
  type SeasonCount,
} from "./constants";
import type { IsoDate } from "./season";
import { defaultWeek, parseWeekRange, type WeekRange } from "./weekRange";

/** URL-parametrar. Namnen syns i delade länkar och ska inte ändras. */
export const QUERY_KEYS = {
  weeks: "v",
  country: "land",
  seasons: "ar",
  favoritesOnly: "fav",
  compare: "jamfor",
} as const;

/** Det som behövs av URLSearchParams. core har inga DOM-typer, och URLSearchParams uppfyller gränssnittet. */
export interface QueryParams {
  get(name: string): string | null;
}

export interface HomeQuery {
  range: WeekRange;
  country: Country | null;
  seasons: SeasonCount;
  favoritesOnly: boolean;
}

export interface ResortQuery {
  highlight: WeekRange | null;
  compareId: string | null;
  seasons: SeasonCount;
}

function parseCountry(value: string | null): Country | null {
  return COUNTRIES.find((country) => country === value) ?? null;
}

function parseSeasonCount(value: string | null): SeasonCount {
  return (
    SEASON_COUNTS.find((count) => String(count) === value) ??
    DEFAULT_SEASON_COUNT
  );
}

/** Startsidans tillstånd ur URL:en. Ogiltiga värden faller tillbaka på standard. */
export function parseHomeQuery(query: QueryParams, today: IsoDate): HomeQuery {
  const week = defaultWeek(today);
  return {
    range: parseWeekRange(query.get(QUERY_KEYS.weeks)) ?? {
      start: week,
      end: week,
    },
    country: parseCountry(query.get(QUERY_KEYS.country)),
    seasons: parseSeasonCount(query.get(QUERY_KEYS.seasons)),
    favoritesOnly: query.get(QUERY_KEYS.favoritesOnly) === "1",
  };
}

/** Ortsidans tillstånd ur URL:en. Jämförelse med sig själv eller okänd ort ignoreras. */
export function parseResortQuery(
  query: QueryParams,
  selfId: string,
  knownIds: ReadonlySet<string>,
): ResortQuery {
  const compare = query.get(QUERY_KEYS.compare);
  return {
    highlight: parseWeekRange(query.get(QUERY_KEYS.weeks)),
    compareId:
      compare && compare !== selfId && knownIds.has(compare) ? compare : null,
    seasons: parseSeasonCount(query.get(QUERY_KEYS.seasons)),
  };
}
