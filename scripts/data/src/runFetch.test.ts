import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { readCached, readUsage, writeCached } from "./cache";
import type { Job } from "./plan";
import { runFetch, type RunDeps } from "./runFetch";
import { fakeSeasonResponse } from "./testing";

let root: string;
beforeEach(async () => {
  root = await mkdtemp(path.join(tmpdir(), "pudersakert-run-"));
});
afterEach(async () => {
  await rm(root, { recursive: true, force: true });
});

function job(resortId: string, startYear = 2024): Job {
  return { resortId, request: { lat: 63, lon: 13, elevation: 800, model: "era5", startYear }, weight: 15 };
}

function deps(respond: () => Response): RunDeps & { calls: number } {
  let now = 1_000_000_000_000;
  const d = {
    calls: 0,
    fetch: async () => {
      d.calls++;
      return respond();
    },
    sleep: async (ms: number) => {
      now += ms;
    },
    now: () => now,
    log: () => {},
  };
  return d;
}

const ok = () => new Response(JSON.stringify(fakeSeasonResponse(2024)), { status: 200 });
const limits = { perMinute: 600, perHour: 5000, perDay: 9000 };

describe("runFetch", () => {
  it("hämtar bara det som saknas i cachen och sparar förbrukningen", async () => {
    await writeCached(root, "are", job("are").request, fakeSeasonResponse(2024));
    const d = deps(ok);
    const result = await runFetch({ jobs: [job("are"), job("salen"), job("idre-fjall")], root, limits, deps: d });
    expect(result).toEqual({ fetched: 2, cached: 1, stopped: null });
    expect(d.calls).toBe(2);
    expect(await readCached(root, "salen", job("salen").request)).not.toBeNull();
    expect(await readUsage(root)).toHaveLength(2);
  });

  it("hämtar igen när refetch matchar", async () => {
    await writeCached(root, "are", job("are").request, fakeSeasonResponse(2024));
    const d = deps(ok);
    const result = await runFetch({ jobs: [job("are")], root, limits, deps: d, refetch: () => true });
    expect(result.fetched).toBe(1);
  });

  it("räknar misslyckade försök i budgeten", async () => {
    let first = true;
    const d = deps(() => {
      if (first) {
        first = false;
        return new Response("{}", { status: 503 });
      }
      return ok();
    });
    await runFetch({ jobs: [job("are")], root, limits, deps: d });
    expect(await readUsage(root)).toHaveLength(2);
  });

  it("stoppar snyggt när Open-Meteos dygnsgräns är nådd", async () => {
    const d = deps(
      () =>
        new Response(JSON.stringify({ error: true, reason: "Daily API request limit exceeded" }), {
          status: 429,
        }),
    );
    const result = await runFetch({ jobs: [job("are"), job("salen")], root, limits, deps: d });
    expect(result.fetched).toBe(0);
    expect(result.stopped).toMatch(/dygnsgräns/i);
    expect(d.calls).toBe(1);
  });

  it("stoppar innan anrop när den egna dygnsbudgeten är slut", async () => {
    const d = deps(ok);
    const tiny = { ...limits, perDay: 20 }; // 90 % = 18, två jobb à 15 ryms inte
    const result = await runFetch({ jobs: [job("are"), job("salen")], root, limits: tiny, deps: d });
    expect(result.fetched).toBe(1);
    expect(result.stopped).toMatch(/budget/i);
    expect(d.calls).toBe(1);
  });
});
