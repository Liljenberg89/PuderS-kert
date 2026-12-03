import { getResort, resorts, seasonLabel } from "@pudersakert/core";
import { parseArgs } from "node:util";
import { FREE_LIMITS } from "./budget";
import { acquireLock, readCached } from "./cache";
import {
  CACHE_ROOT,
  DEFAULT_MAX_WEIGHT_PER_DAY,
  OPEN_METEO_MODEL,
  SEASON_COUNT,
} from "./config";
import { planJobs, targetSeasons, type Job } from "./plan";
import { runFetch } from "./runFetch";

const USAGE = `Användning: npm run data:build -- [flaggor]

  --dry-run              visa plan och uppskattad vikt, hämta inget
  --max-weight=<n>       max viktade anrop per dygn (standard ${DEFAULT_MAX_WEIGHT_PER_DAY})
  --refetch=<id>[:<år>]  hämta en ort (och ev. bara en säsong, startår) igen trots cache
  --help                 visa den här texten`;

/** "are" eller "are:2024" → filter för jobb. Okänt id eller år avbryter. */
function parseRefetch(value: string | undefined): ((job: Job) => boolean) | undefined {
  if (value === undefined) return undefined;
  const match = /^([a-z0-9-]+)(?::(\d{4}))?$/.exec(value);
  if (!match || !getResort(match[1]!)) throw new Error(`Okänd ort i --refetch: ${value}`);
  const [, id, year] = match;
  return (job) => job.resortId === id && (year === undefined || job.request.startYear === Number(year));
}

function parseMaxWeight(value: string | undefined): number {
  if (value === undefined) return DEFAULT_MAX_WEIGHT_PER_DAY;
  const weight = Number(value);
  if (!Number.isInteger(weight) || weight < 100 || weight > FREE_LIMITS.perDay) {
    throw new Error(`--max-weight måste vara ett heltal mellan 100 och ${FREE_LIMITS.perDay}`);
  }
  return weight;
}

async function main(): Promise<number> {
  const { values } = parseArgs({
    options: {
      "dry-run": { type: "boolean", default: false },
      "max-weight": { type: "string" },
      refetch: { type: "string" },
      help: { type: "boolean", default: false },
    },
  });
  if (values.help) {
    console.log(USAGE);
    return 0;
  }

  const today = new Date().toISOString().slice(0, 10);
  const seasons = targetSeasons(today, SEASON_COUNT);
  const jobs = planJobs(resorts, seasons, OPEN_METEO_MODEL);
  const refetch = parseRefetch(values.refetch);
  const maxWeight = parseMaxWeight(values["max-weight"]);

  if (values["dry-run"]) {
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
    return 0;
  }

  const releaseLock = await acquireLock(CACHE_ROOT);
  const result = await runFetch({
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
  console.log(`Hämtade ${result.fetched}, fanns i cachen ${result.cached}, av ${jobs.length}.`);
  if (result.stopped) {
    console.log(result.stopped);
    return 2;
  }
  return 0;
}

main().then(
  (code) => process.exit(code),
  (error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  },
);
