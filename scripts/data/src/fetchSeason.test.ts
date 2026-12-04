import { describe, expect, it } from "vitest";
import { fetchSeason, QuotaExceededError, type FetchDeps } from "./fetchSeason";
import { fakeSeasonResponse } from "./testing";

const url = new URL("https://archive-api.open-meteo.com/v1/archive?x=1");

function deps(
  responses: (Response | Error)[],
): FetchDeps & { waits: number[]; calls: number; attempts: number } {
  const state = { waits: [] as number[], calls: 0, attempts: 0 };
  return {
    get waits() {
      return state.waits;
    },
    get calls() {
      return state.calls;
    },
    get attempts() {
      return state.attempts;
    },
    onAttempt: async () => {
      state.attempts++;
    },
    fetch: async () => {
      const response = responses[state.calls++];
      if (!response) throw new Error("för många anrop");
      if (response instanceof Error) throw response;
      return response;
    },
    sleep: async (ms) => {
      state.waits.push(ms);
    },
  };
}

const ok = () => new Response(JSON.stringify(fakeSeasonResponse(2024)), { status: 200 });
const error = (status: number, reason: string, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify({ error: true, reason }), { status, headers });

describe("fetchSeason", () => {
  it("returnerar ett validerat svar", async () => {
    const d = deps([ok()]);
    const response = await fetchSeason(url, d);
    expect(response.hourly_units.snowfall).toBe("cm");
    expect(d.calls).toBe(1);
  });

  it("väntar enligt Retry-After vid 429 och försöker igen", async () => {
    const d = deps([error(429, "Minutely API request limit exceeded", { "Retry-After": "12" }), ok()]);
    await fetchSeason(url, d);
    expect(d.waits).toEqual([12_000]);
  });

  it("använder exponentiell backoff vid 429 och 5xx utan Retry-After", async () => {
    const d = deps([error(429, "Too many requests"), error(503, "Unavailable"), ok()]);
    await fetchSeason(url, d);
    expect(d.waits).toEqual([30_000, 60_000]);
  });

  it("ger upp efter 6 försök", async () => {
    const d = deps(Array.from({ length: 6 }, () => error(503, "Unavailable")));
    await expect(fetchSeason(url, d)).rejects.toThrow(/6 försök/);
    expect(d.calls).toBe(6);
  });

  it("stoppar med QuotaExceededError när dygnsgränsen är nådd", async () => {
    const d = deps([error(429, "Daily API request limit exceeded. Please try again tomorrow.")]);
    await expect(fetchSeason(url, d)).rejects.toBeInstanceOf(QuotaExceededError);
  });

  it("stoppar med QuotaExceededError när timgränsen är nådd", async () => {
    const d = deps([error(429, "Hourly API request limit exceeded. Please try again in the next hour.")]);
    await expect(fetchSeason(url, d)).rejects.toBeInstanceOf(QuotaExceededError);
    expect(d.waits).toEqual([]);
  });

  it("stoppar i stället för att sova när Retry-After är längre än en timme", async () => {
    const d = deps([error(429, "Slow down", { "Retry-After": "86400" })]);
    await expect(fetchSeason(url, d)).rejects.toBeInstanceOf(QuotaExceededError);
    expect(d.waits).toEqual([]);
  });

  it("försöker igen vid nätverksfel", async () => {
    const d = deps([new TypeError("fetch failed"), ok()]);
    await fetchSeason(url, d);
    expect(d.waits).toEqual([30_000]);
  });

  it("anropar onAttempt före varje försök, även misslyckade", async () => {
    const d = deps([error(503, "Unavailable"), ok()]);
    await fetchSeason(url, d);
    expect(d.attempts).toBe(2);
  });

  it("kortar och rensar orsaken från API:t", async () => {
    const d = deps([error(400, "::add-mask::hemligt\n" + "x".repeat(500))]);
    const message = await fetchSeason(url, d).then(
      () => "",
      (e: unknown) => (e instanceof Error ? e.message : ""),
    );
    expect(message).toMatch(/^Open-Meteo svarade 400/);
    expect(message).not.toMatch(/[\r\n]/);
    expect(message.length).toBeLessThan(300);
  });

  it("avbryter direkt vid andra 4xx", async () => {
    const d = deps([error(400, "Parameter 'models' is invalid")]);
    await expect(fetchSeason(url, d)).rejects.toThrow(/400.*models/);
    expect(d.calls).toBe(1);
  });

  it("avvisar svar som inte följer schemat", async () => {
    const d = deps([new Response(JSON.stringify({ hello: "world" }), { status: 200 })]);
    await expect(fetchSeason(url, d)).rejects.toThrow(/schema/i);
  });
});
