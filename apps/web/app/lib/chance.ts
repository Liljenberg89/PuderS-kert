import {
  chanceLevel,
  lastCompletedSeason,
  parseSeasonLabel,
  seasonWeekIndex,
  type ChanceLevel,
  type ChanceLevelId,
  type DatasetMeta,
  type IsoDate,
  type Safety,
  type SeasonStartYear,
  type WeekProfile,
  type WeekRange,
} from "@pudersakert/core";

/** Chansnivån för en pudersäkerhet, eller null när ingen vinter kunde bedömas. */
export function chanceOf(safety: Safety): ChanceLevel | null {
  return chanceLevel(safety.ratio);
}

/**
 * Säsongen som datum i veckoväljaren och kalendern räknas för: säsongen efter den senaste i
 * datan, alltså den som besökaren planerar för. Utan meta används senaste avslutade säsong + 1.
 * Med meta ger förrendering och hydrering samma år, oavsett dagens datum.
 */
export function calendarSeason(
  meta: Pick<DatasetMeta, "seasons"> | null,
  today: IsoDate,
): SeasonStartYear {
  const last = meta?.seasons.at(-1);
  const parsed = last ? parseSeasonLabel(last) : null;
  return (parsed ?? lastCompletedSeason(today)) + 1;
}

/**
 * Veckorna grupperade per nivå som sammanhängande intervall i säsongsordning, till exempel
 * goda → [v.1–2, v.10–11]. Veckor utan data hamnar under null.
 */
export function levelRuns(
  profile: readonly WeekProfile[],
): Map<ChanceLevelId | null, WeekRange[]> {
  const runs = new Map<ChanceLevelId | null, WeekRange[]>();
  profile.forEach((p, i) => {
    const id = chanceLevel(p.safety.ratio)?.id ?? null;
    const before = profile[i - 1];
    const continues =
      before !== undefined &&
      (chanceLevel(before.safety.ratio)?.id ?? null) === id &&
      seasonWeekIndex(before.week) === seasonWeekIndex(p.week) - 1;
    const list = runs.get(id) ?? [];
    const last = list.at(-1);
    if (continues && last)
      list[list.length - 1] = { start: last.start, end: p.week };
    else list.push({ start: p.week, end: p.week });
    runs.set(id, list);
  });
  return runs;
}
