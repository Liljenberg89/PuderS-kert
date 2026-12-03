import {
  measurementElevation,
  seasonWeekIndex,
  timeZoneOf,
  weeklyAggregates,
  type Resort,
  type WeeklyAggregate,
} from "@pudersakert/core";
import type { SeasonInput } from "./aggregate";
import { toHourlySnowfall } from "./openMeteo";

/** Gränser som jämförs i kalibreringen, i cm på 24 timmar. */
export const REPORT_THRESHOLDS = [10, 15, 20, 25] as const;

/** Sportlovsveckan, som många svenska skidåkare planerar efter. */
const REFERENCE_WEEK = 8;

export interface ThresholdStats {
  thresholdCm: number;
  /** Median av antal puderdagar per säsong (bara kompletta veckor räknas). */
  medianPowderDays: number;
  /** Andel kompletta veckor med minst en puderdag. NaN om inga kompletta veckor finns. */
  weekShare: number;
  /** Andel säsonger med minst en puderdag i v.8, bland säsonger där v.8 är komplett. */
  week8Share: number;
}

export interface ResortReport {
  resortId: string;
  requestedElevation: number;
  gridElevation: number | null;
  seasonCount: number;
  stats: ThresholdStats[];
}

function median(values: readonly number[]): number {
  if (values.length === 0) return Number.NaN;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[mid]! : (sorted[mid - 1]! + sorted[mid]!) / 2;
}

function share(rows: readonly WeeklyAggregate[]): number {
  return rows.length === 0 ? Number.NaN : rows.filter((r) => r.powderDays > 0).length / rows.length;
}

function statsFor(seasons: readonly WeeklyAggregate[][], thresholdCm: number): ThresholdStats {
  const complete = seasons.map((rows) => rows.filter((r) => r.complete));
  const week8 = seasons
    .map((rows) => rows[seasonWeekIndex(REFERENCE_WEEK)]!)
    .filter((row) => row.complete);
  return {
    thresholdCm,
    medianPowderDays: median(complete.map((rows) => rows.reduce((sum, r) => sum + r.powderDays, 0))),
    weekShare: share(complete.flat()),
    week8Share: share(week8),
  };
}

/** Kalibreringssiffror för en ort, för alla gränser i REPORT_THRESHOLDS. */
export function resortReport(resort: Resort, seasons: readonly SeasonInput[]): ResortReport {
  const timeZone = timeZoneOf(resort);
  return {
    resortId: resort.id,
    requestedElevation: measurementElevation(resort),
    gridElevation: seasons[0]?.response.elevation ?? null,
    seasonCount: seasons.length,
    stats: REPORT_THRESHOLDS.map((thresholdCm) =>
      statsFor(
        seasons.map(({ startYear, response }) =>
          weeklyAggregates(toHourlySnowfall(response), timeZone, startYear, thresholdCm),
        ),
        thresholdCm,
      ),
    ),
  };
}

const percent = (x: number) => (Number.isNaN(x) ? "–" : `${Math.round(x * 100)} %`);
const number = (x: number) => (Number.isNaN(x) ? "–" : String(Math.round(x * 10) / 10));

function cells(stats: readonly ThresholdStats[]): string[] {
  return stats.map((s) => `${number(s.medianPowderDays)} / ${percent(s.weekShare)} / ${percent(s.week8Share)}`);
}

function mean(values: readonly number[]): number {
  const present = values.filter((v) => !Number.isNaN(v));
  return present.length === 0 ? Number.NaN : present.reduce((a, b) => a + b, 0) / present.length;
}

/**
 * Tabell i markdown. Varje gränskolumn visar: median puderdagar per säsong / andel veckor
 * med puderdag / andel säsonger med puderdag i v.8.
 */
export function formatReport(reports: readonly ResortReport[]): string {
  const header = ["Ort", "Höjd begärd", "Höjd i svar", "Säsonger", ...REPORT_THRESHOLDS.map((t) => `${t} cm`)];
  const rows = reports.map((r) => [
    r.resortId,
    String(r.requestedElevation),
    r.gridElevation === null ? "–" : String(r.gridElevation),
    String(r.seasonCount),
    ...cells(r.stats),
  ]);
  const overall: ThresholdStats[] = REPORT_THRESHOLDS.map((thresholdCm, i) => ({
    thresholdCm,
    medianPowderDays: median(reports.map((r) => r.stats[i]!.medianPowderDays).filter((v) => !Number.isNaN(v))),
    weekShare: mean(reports.map((r) => r.stats[i]!.weekShare)),
    week8Share: mean(reports.map((r) => r.stats[i]!.week8Share)),
  }));
  rows.push(["Alla orter", "", "", "", ...cells(overall)]);
  const line = (cols: readonly string[]) => `| ${cols.join(" | ")} |`;
  return [
    "# Kalibrering av puderdagar",
    "",
    "Per gräns: median puderdagar per säsong / andel veckor med puderdag / andel säsonger med puderdag i v.8.",
    "Alla orter: median av ortmedianer / medel av andelarna.",
    "",
    line(header),
    line(header.map(() => "---")),
    ...rows.map(line),
    "",
  ].join("\n");
}
