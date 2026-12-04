import type { WeekProfile } from "./metrics";
import { seasonWeekIndex } from "./season";
import type { WeekRange } from "./weekRange";

export type ChanceLevelId = "mycket-goda" | "goda" | "sma" | "nastan-aldrig";

export interface ChanceLevel {
  id: ChanceLevelId;
  label: string;
  /** Lägsta andel vintrar med puder för nivån. */
  min: number;
}

/**
 * Chansnivåer för andelen vintrar med puder, bästa först. Gränserna är valda så att
 * "goda chanser" och bättre motsvarar ungefär den bästa tredjedelen av alla ort-veckor
 * (kalibrerat på data med 10 cm-gräns, december 2026).
 */
export const CHANCE_LEVELS: readonly ChanceLevel[] = [
  { id: "mycket-goda", label: "Mycket goda chanser", min: 0.45 },
  { id: "goda", label: "Goda chanser", min: 0.3 },
  { id: "sma", label: "Små chanser", min: 0.1 },
  { id: "nastan-aldrig", label: "Nästan aldrig", min: 0 },
];

// Andelar som 3/10 och 9/20 ska hamna på rätt sida av gränsen trots flyttalsfel.
const EPSILON = 1e-9;

/** Nivån för en andel, eller null när ingen vinter kunde bedömas. */
export function chanceLevel(ratio: number | null): ChanceLevel | null {
  if (ratio === null) return null;
  return CHANCE_LEVELS.find((level) => ratio + EPSILON >= level.min) ?? null;
}

export interface BestPeriod {
  range: WeekRange;
  level: ChanceLevelId;
}

/**
 * Säsongens bästa perioder: intilliggande veckor på den högsta nivån som förekommer,
 * sorterade på längd (en sammanhängande period är lättare att planera en resa efter
 * än en enstaka vecka), sedan genomsnittlig andel, sedan tidigast. Tomt om ingen vecka
 * når "små chanser".
 */
export function bestPeriods(
  profile: readonly WeekProfile[],
  max = 2,
): BestPeriod[] {
  const levelOf = (p: WeekProfile) => chanceLevel(p.safety.ratio);
  const rank = (p: WeekProfile) => {
    const level = levelOf(p);
    return level ? CHANCE_LEVELS.indexOf(level) : CHANCE_LEVELS.length;
  };
  const sorted = [...profile].sort(
    (a, b) => seasonWeekIndex(a.week) - seasonWeekIndex(b.week),
  );
  const best = Math.min(...sorted.map(rank));
  const top = CHANCE_LEVELS[best];
  if (!top || top.id === "nastan-aldrig") return [];

  const runs: WeekProfile[][] = [];
  for (const p of sorted) {
    if (rank(p) !== best) continue;
    const last = runs.at(-1)?.at(-1);
    if (last && seasonWeekIndex(p.week) === seasonWeekIndex(last.week) + 1) {
      runs.at(-1)!.push(p);
    } else {
      runs.push([p]);
    }
  }

  const mean = (run: WeekProfile[]) =>
    run.reduce((sum, p) => sum + (p.safety.ratio ?? 0), 0) / run.length;
  return runs
    .map((run, order) => ({ run, order, mean: mean(run) }))
    .sort(
      (a, b) =>
        b.run.length - a.run.length || b.mean - a.mean || a.order - b.order,
    )
    .slice(0, max)
    .map(({ run }) => ({
      range: { start: run[0]!.week, end: run.at(-1)!.week },
      level: top.id,
    }));
}
