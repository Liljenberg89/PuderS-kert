import { pruneUsage, waitTimeMs, type Limits } from "./budget";
import { readCached, readUsage, writeCached, writeUsage } from "./cache";
import { fetchSeason, QuotaExceededError, type FetchDeps } from "./fetchSeason";
import { buildUrl } from "./openMeteo";
import type { Job } from "./plan";

export interface RunDeps extends FetchDeps {
  now: () => number;
  log: (message: string) => void;
}

export interface RunOptions {
  jobs: readonly Job[];
  /** Cachekatalogen, t.ex. .cache/open-meteo/v1. */
  root: string;
  limits: Limits;
  deps: RunDeps;
  /** Jobb som ska hämtas igen trots att de finns i cachen. */
  refetch?: (job: Job) => boolean;
}

export interface RunResult {
  fetched: number;
  cached: number;
  /** Varför körningen avbröts i förtid, eller null om alla jobb är klara. */
  stopped: string | null;
}

/**
 * Hämtar alla jobb som saknas i cachen, i takt med viktbudgeten. Kan avbrytas och köras
 * igen när som helst: varje svar skrivs atomiskt till cachen så snart det kommit.
 */
export async function runFetch({ jobs, root, limits, deps, refetch }: RunOptions): Promise<RunResult> {
  const result: RunResult = { fetched: 0, cached: 0, stopped: null };

  for (const [index, job] of jobs.entries()) {
    if (!refetch?.(job) && (await readCached(root, job.resortId, job.request))) {
      result.cached++;
      continue;
    }

    let usage = pruneUsage(await readUsage(root), deps.now());
    const wait = waitTimeMs(usage, deps.now(), job.weight, limits);
    if (wait === Infinity) {
      result.stopped = "Den egna dygnsbudgeten är slut. Kör igen om ett dygn.";
      break;
    }
    if (wait > 0) {
      deps.log(`Väntar ${Math.ceil(wait / 1000)} s på budgeten…`);
      await deps.sleep(wait);
    }

    // Varje försök, även misslyckade, räknas i budgeten innan anropet görs.
    const onAttempt = async () => {
      usage = [...usage, { at: deps.now(), weight: job.weight }];
      await writeUsage(root, usage);
    };
    try {
      const response = await fetchSeason(buildUrl(job.request), { ...deps, onAttempt });
      await writeCached(root, job.resortId, job.request, response);
    } catch (error) {
      if (error instanceof QuotaExceededError) {
        result.stopped = `${error.message}. Kör igen senare.`;
        break;
      }
      throw error;
    }
    result.fetched++;
    deps.log(`[${index + 1}/${jobs.length}] ${job.resortId} ${job.request.startYear}`);
  }
  return result;
}
