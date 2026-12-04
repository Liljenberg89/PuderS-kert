/**
 * T11: jämför Open-Meteo-modeller och höjdval för tre orter och en säsong.
 * Körs en gång för hand: `npm run data:experiment`. Använder samma cache och budget som
 * data:build, så svaren för mitthöjd och vald modell återanvänds vid den fulla hämtningen.
 */
import {
  getResort,
  measurementElevation,
  seasonLabel,
  timeZoneOf,
  weeklyAggregates,
  type Resort,
} from "@pudersakert/core";
import { FREE_LIMITS } from "./budget";
import { acquireLock, readCached } from "./cache";
import { CACHE_ROOT, DEFAULT_MAX_WEIGHT_PER_DAY } from "./config";
import { toHourlySnowfall, type SeasonRequest } from "./openMeteo";
import { estimateWeight, type Job } from "./plan";
import { runFetch } from "./runFetch";

const RESORT_IDS = ["are", "st-anton", "chamonix"];
const MODELS = ["era5", "era5_land", "era5_seamless"];
const START_YEAR = 2023;

function elevations(resort: Resort): [string, number | "nan"][] {
  return [
    ["nan", "nan"],
    ["dal", resort.baseElevation],
    ["mitt", measurementElevation(resort)],
    ["topp", resort.topElevation],
  ];
}

function jobsFor(resort: Resort): { label: string; model: string; job: Job }[] {
  return MODELS.flatMap((model) =>
    elevations(resort).map(([label, elevation]) => {
      const request: SeasonRequest = { lat: resort.lat, lon: resort.lon, elevation, model, startYear: START_YEAR };
      return { label, model, job: { resortId: resort.id, request, weight: estimateWeight(214) } };
    }),
  );
}

async function main(): Promise<void> {
  const resorts = RESORT_IDS.map((id) => getResort(id)!);
  const all = resorts.flatMap(jobsFor);
  const release = await acquireLock(CACHE_ROOT);
  const result = await runFetch({
    jobs: all.map((a) => a.job),
    root: CACHE_ROOT,
    limits: { ...FREE_LIMITS, perDay: DEFAULT_MAX_WEIGHT_PER_DAY },
    deps: {
      fetch: (url) => fetch(url, { redirect: "error", signal: AbortSignal.timeout(60_000) }),
      sleep: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
      now: () => Date.now(),
      log: (message) => console.error(message),
    },
  }).finally(release);
  if (result.stopped) throw new Error(result.stopped);

  console.log(`# Experiment ${seasonLabel(START_YEAR)}\n`);
  console.log("| Ort | Modell | Höjd | Begärd | I svar | Säsong cm | Max 24 h | Puderdagar ≥15 | Veckor med puder |");
  console.log("| --- | --- | --- | --- | --- | --- | --- | --- | --- |");
  for (const { label, model, job } of all) {
    const response = await readCached(CACHE_ROOT, job.resortId, job.request);
    if (!response) throw new Error(`saknas: ${job.resortId} ${model} ${label}`);
    const rows = weeklyAggregates(toHourlySnowfall(response), timeZoneOf(getResort(job.resortId)!), START_YEAR, 15);
    const total = rows.reduce((s, r) => s + r.totalCm, 0);
    const max = Math.max(...rows.map((r) => r.max24hCm));
    const days = rows.reduce((s, r) => s + r.powderDays, 0);
    const weeks = rows.filter((r) => r.powderDays > 0).length;
    const nulls = response.hourly.snowfall.filter((v) => v === null).length;
    console.log(
      `| ${job.resortId} | ${model} | ${label} | ${job.request.elevation} | ${response.elevation} | ${Math.round(total)}${nulls ? ` (${nulls} null)` : ""} | ${Math.round(max)} | ${days} | ${weeks} |`,
    );
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
