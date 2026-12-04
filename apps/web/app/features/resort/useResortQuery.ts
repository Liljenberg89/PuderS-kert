import {
  DEFAULT_SEASON_COUNT,
  formatWeekRange,
  parseResortQuery,
  QUERY_KEYS,
  resorts,
  type ResortQuery,
} from "@pudersakert/core";
import { useSearchParams } from "react-router";
import { useHydrated } from "../../lib/useHydrated";

const knownIds = new Set(resorts.map((r) => r.id));
const NO_PARAMS = new URLSearchParams();

/**
 * Ortsidans tillstånd i URL:en. Före hydrering används standardvärden, så att det
 * förrenderade innehållet (10 säsonger, ingen markering) matchar vid hydrering.
 */
export function useResortQuery(
  selfId: string,
): [ResortQuery, (next: Partial<ResortQuery>) => void] {
  const hydrated = useHydrated();
  const [params, setParams] = useSearchParams();
  const query = parseResortQuery(
    hydrated ? params : NO_PARAMS,
    selfId,
    knownIds,
  );

  function update(next: Partial<ResortQuery>) {
    const merged = { ...query, ...next };
    const out = new URLSearchParams();
    if (merged.highlight)
      out.set(QUERY_KEYS.weeks, formatWeekRange(merged.highlight));
    if (merged.seasons !== DEFAULT_SEASON_COUNT)
      out.set(QUERY_KEYS.seasons, String(merged.seasons));
    if (merged.compareId) out.set(QUERY_KEYS.compare, merged.compareId);
    setParams(out, { replace: true, preventScrollReset: true });
  }

  return [query, update];
}
