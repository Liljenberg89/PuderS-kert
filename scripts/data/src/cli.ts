import {
  getResort,
  OPEN_METEO_MODEL,
  POWDER_THRESHOLD_CM,
  resorts,
  seasonLabel,
} from "@pudersakert/core";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { parseArgs } from "node:util";
import type { SeasonInput } from "./aggregate";
import { FREE_LIMITS } from "./budget";
import { buildDataset } from "./build";
import { acquireLock, readCached } from "./cache";
import {
  CACHE_ROOT,
  DATA_DIR,
  DEFAULT_MAX_WEIGHT_PER_DAY,
  REPORTS_DIR,
  SEASON_COUNT,
} from "./config";
import { toHourlySnowfall, type OpenMeteoArchiveResponse } from "./openMeteo";
import { planJobs, targetSeasons, type Job } from "./plan";
import { formatReport, resortReport, type ResortReport } from "./report";
import { runFetch } from "./runFetch";
import { validateSeason } from "./validate";

const USAGE = `Användning: npm run data:build -- [flaggor]

  --dry-run              visa plan och uppskattad vikt, hämta inget
  --report-only          skriv bara kalibreringsrapporten från cachen, hämta och skriv ingen data
  --max-weight=<n>       max viktade anrop per dygn (standard ${DEFAULT_MAX_WEIGHT_PER_DAY})
  --refetch=<id>[:<år>]  hämta en ort (och ev. bara en säsong, startår) igen trots cache
  --help                 visa den här texten

Exit: 0 klart, 1 fel (inget skrivet), 2 kvoten slut (kör igen senare).`;

/** "are" eller "are:2024" → filter för jobb. Okänt id avbryter. */
function parseRefetch(value: string | undefined): ((job: Job) => boolean) | undefined {
  if (value === undefined) return undefined;
  const match = /^([a-z0-9-]+)(?::(\d{4}))?$/.exec(value);
  if (!match || !getResort(match[1]!)) throw new Error(`Okänd ort i --refetch: ${value}`);
  const [, id, year] = match;
  return (job) =>
    job.resortId === id && (year === undefined || job.request.startYear === Number(year));
}

function parseMaxWeight(value: string | undefined): number {
  if (value === undefined) return DEFAULT_MAX_WEIGHT_PER_DAY;
  const weight = Number(value);
  if (!Number.isInteger(weight) || weight < 100 || weight > FREE_LIMITS.perDay) {
    throw new Error(`--max-weight måste vara ett heltal mellan 100 och ${FREE_LIMITS.perDay}`);
  }
  return weight;
}

/** Läser cachat svar för en ort och säsong enligt planen. */
function cacheLoader(jobs: readonly Job[]) {
  const byKey = new Map(jobs.map((job) => [`${job.resortId}:${job.request.startYear}`, job]));
  return async (resortId: string, startYear: number): Promise<OpenMeteoArchiveResponse | null> => {
    const job = byKey.get(`${resortId}:${startYear}`);
    return job ? readCached(CACHE_ROOT, resortId, job.request) : null;
  };
}

async function dryRun(jobs: readonly Job[], seasons: readonly number[], maxWeight: number, refetch?: (job: Job) => boolean) {
  let cachedJobs = 0;
  let missingWeight = 0;
  for (const job of jobs) {
    if (!refetch?.(job) && (await readCached(CACHE_ROOT, job.resortId, job.request))) cachedJobs++;
    else missingWeight += job.weight;
  }
  const totalWeight = jobs.reduce((sum, job) => sum + job.weight, 0);
  console.log(
    [
      `Säsonger: ${seasonLabel(seasons[0]!)} … ${seasonLabel(seasons.at(-1)!)} (${seasons.length})`,
      `Orter: ${resorts.length}, modell: ${OPEN_METEO_MODEL}`,
      `Jobb: ${jobs.length}, varav ${cachedJobs} i cachen`,
      `Vikt totalt: ${Math.round(totalWeight)}, kvar att hämta: ${Math.round(missingWeight)}`,
      `Dygn med --max-weight=${maxWeight}: ${Math.ceil(missingWeight / (maxWeight * 0.9))}`,
    ].join("\n"),
  );
}

/** Kalibreringsrapport över de godkända säsonger som finns i cachen. */
async function writeReport(jobs: readonly Job[], seasons: readonly number[]): Promise<void> {
  const load = cacheLoader(jobs);
  const reports: ResortReport[] = [];
  for (const resort of resorts) {
    const inputs: SeasonInput[] = [];
    for (const startYear of seasons) {
      const response = await load(resort.id, startYear);
      if (response && validateSeason(toHourlySnowfall(response), startYear).errors.length === 0) {
        inputs.push({ startYear, response });
      }
    }
    if (inputs.length > 0) reports.push(resortReport(resort, inputs));
  }
  const text = formatReport(reports);
  await mkdir(REPORTS_DIR, { recursive: true });
  const file = path.join(REPORTS_DIR, `kalibrering-${new Date().toISOString().slice(0, 10)}.md`);
  await writeFile(file, text, "utf8");
  console.log(`${text}\nRapporten är sparad i ${file}`);
}

async function fetchAll(jobs: readonly Job[], maxWeight: number, refetch?: (job: Job) => boolean) {
  const releaseLock = await acquireLock(CACHE_ROOT);
  return runFetch({
    jobs,
    root: CACHE_ROOT,
    limits: { ...FREE_LIMITS, perDay: maxWeight },
    refetch,
    deps: {
      fetch: (url) => fetch(url, { redirect: "error", signal: AbortSignal.timeout(60_000) }),
      sleep: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
      now: () => Date.now(),
      log: (message) => console.log(message),
    },
  }).finally(releaseLock);
}

async function build(jobs: readonly Job[], seasons: readonly number[]): Promise<number> {
  const result = await buildDataset({
    resorts,
    seasons,
    load: cacheLoader(jobs),
    model: OPEN_METEO_MODEL,
    thresholdCm: POWDER_THRESHOLD_CM,
    dataDir: DATA_DIR,
    now: () => new Date(),
  });
  for (const warning of result.warnings) console.warn(`Varning: ${warning}`);
  for (const error of result.errors) console.error(`Fel: ${error}`);
  if (result.errors.length > 0) {
    console.error(`${result.errors.length} fel. Ingen data skrevs.`);
    return 1;
  }
  console.log(result.changed ? `data/ är uppdaterad.` : "data/ är redan aktuell.");
  return 0;
}

async function main(): Promise<number> {
  const { values } = parseArgs({
    options: {
      "dry-run": { type: "boolean", default: false },
      "report-only": { type: "boolean", default: false },
      "max-weight": { type: "string" },
      refetch: { type: "string" },
      help: { type: "boolean", default: false },
    },
  });
  if (values.help) {
    console.log(USAGE);
    return 0;
  }

  const seasons = targetSeasons(new Date().toISOString().slice(0, 10), SEASON_COUNT);
  const jobs = planJobs(resorts, seasons, OPEN_METEO_MODEL);
  const refetch = parseRefetch(values.refetch);
  const maxWeight = parseMaxWeight(values["max-weight"]);

  if (values["dry-run"]) {
    await dryRun(jobs, seasons, maxWeight, refetch);
    return 0;
  }
  if (values["report-only"]) {
    await writeReport(jobs, seasons);
    return 0;
  }

  const result = await fetchAll(jobs, maxWeight, refetch);
  console.log(`Hämtade ${result.fetched}, fanns i cachen ${result.cached}, av ${jobs.length}.`);
  if (result.stopped) {
    console.log(result.stopped);
    return 2;
  }
  const code = await build(jobs, seasons);
  if (code === 0) await writeReport(jobs, seasons);
  return code;
}

main().then(
  (code) => process.exit(code),
  (error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  },
);
