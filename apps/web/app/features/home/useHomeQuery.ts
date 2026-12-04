import {
  DEFAULT_SEASON_COUNT,
  formatWeekRange,
  parseHomeQuery,
  QUERY_KEYS,
  type HomeQuery,
  type IsoDate,
} from "@pudersakert/core";
import { useSearchParams } from "react-router";

/** Startsidans tillstånd i URL:en. Ändringar ersätter historikposten och behåller scrollen. */
export function useHomeQuery(
  today: IsoDate,
): [HomeQuery, (next: Partial<HomeQuery>) => void] {
  const [params, setParams] = useSearchParams();
  const query = parseHomeQuery(params, today);

  function update(next: Partial<HomeQuery>) {
    const merged = { ...query, ...next };
    const out = new URLSearchParams();
    out.set(QUERY_KEYS.weeks, formatWeekRange(merged.range));
    if (merged.country) out.set(QUERY_KEYS.country, merged.country);
    if (merged.seasons !== DEFAULT_SEASON_COUNT)
      out.set(QUERY_KEYS.seasons, String(merged.seasons));
    if (merged.favoritesOnly) out.set(QUERY_KEYS.favoritesOnly, "1");
    setParams(out, { replace: true, preventScrollReset: true });
  }

  return [query, update];
}
