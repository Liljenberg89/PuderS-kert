import { resorts } from "@pudersakert/core";
import { describe, expect, it } from "vitest";
import { estimateWeight, planJobs, targetSeasons } from "./plan";

describe("targetSeasons", () => {
  it("ger de 20 senaste avslutade säsongerna", () => {
    const seasons = targetSeasons("2026-12-03", 20);
    expect(seasons).toHaveLength(20);
    expect(seasons[0]).toBe(2006);
    expect(seasons.at(-1)).toBe(2025);
  });
});

describe("estimateWeight", () => {
  it("räknar 14 dagar som ett anrop och minst ett anrop", () => {
    expect(estimateWeight(14)).toBe(1);
    expect(estimateWeight(3)).toBe(1);
    expect(estimateWeight(28)).toBe(2);
    expect(estimateWeight(212)).toBeCloseTo(15.14, 2);
  });
});

describe("planJobs", () => {
  it("ger 800 jobb och cirka 12 200 i vikt för 40 orter × 20 säsonger", () => {
    const jobs = planJobs(resorts, targetSeasons("2026-12-03", 20), "era5");
    expect(jobs).toHaveLength(800);
    const weight = jobs.reduce((sum, job) => sum + job.weight, 0);
    expect(weight).toBeGreaterThan(12_000);
    expect(weight).toBeLessThan(12_400);
  });

  it("använder mäthöjden och modellen", () => {
    const [job] = planJobs(resorts.slice(0, 1), [2024], "era5");
    expect(job?.request).toMatchObject({ elevation: 733, model: "era5", startYear: 2024 }); // Sälen: (579 + 887) / 2
  });
});
