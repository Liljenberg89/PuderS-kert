import {
  DATA_FORMAT_VERSION,
  SEASON_WEEKS,
  seasonLabel,
  type ResortWeeklyFile,
  type SeasonWeek,
} from "@pudersakert/core";

interface FixtureOptions {
  /** Antal säsonger, de senaste slutar 2024/25. */
  seasons?: number;
  /** Puderdagar för en vecka och säsong (0 = äldst). */
  powder?: (week: SeasonWeek, season: number) => number;
  /** Snö i cm per vecka. */
  totalCm?: (week: SeasonWeek, season: number) => number;
  /** Medeltemperatur i °C per vecka. */
  tempC?: (week: SeasonWeek, season: number) => number | null;
  /** Andel av puderdagarna som är torra (avrundas nedåt). */
  dryShare?: number;
}

/** Datafil för tester av webben. */
export function fixtureFile(
  resortId: string,
  options: FixtureOptions = {},
): ResortWeeklyFile {
  const count = options.seasons ?? 10;
  const powder = options.powder ?? (() => 0);
  const totalCm = options.totalCm ?? (() => 10);
  const tempC = options.tempC ?? (() => -8);
  const dryShare = options.dryShare ?? 1;
  return {
    formatVersion: DATA_FORMAT_VERSION,
    resortId,
    measuredAt: {
      lat: 0,
      lon: 0,
      elevation: 1000,
      gridElevation: 1000,
      timeZone: "Europe/Vienna",
    },
    weeks: [...SEASON_WEEKS],
    seasons: Array.from({ length: count }, (_, s) => ({
      season: seasonLabel(2024 - count + 1 + s),
      powderDays: SEASON_WEEKS.map((w) => powder(w, s)),
      dryPowderDays: SEASON_WEEKS.map((w) =>
        Math.floor(powder(w, s) * dryShare),
      ),
      max24hCm: SEASON_WEEKS.map((w) => (powder(w, s) > 0 ? 20 : 5)),
      totalCm: SEASON_WEEKS.map((w) => totalCm(w, s)),
      meanTempC: SEASON_WEEKS.map((w) => tempC(w, s)),
      incompleteWeeks: [],
    })),
  };
}

/** Puder i vecka `week` de första `hits` säsongerna. */
export function hitsIn(week: SeasonWeek, hits: number) {
  return (w: SeasonWeek, s: number) => (w === week && s < hits ? 1 : 0);
}
