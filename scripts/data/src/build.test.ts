import { getResort, type Resort } from "@pudersakert/core";
import { existsSync } from "node:fs";
import { mkdtemp, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { buildDataset } from "./build";
import type { OpenMeteoArchiveResponse } from "./openMeteo";
import { fakeSeasonResponse } from "./testing";

let dir: string;
beforeEach(async () => {
  dir = await mkdtemp(path.join(tmpdir(), "pudersakert-build-"));
});
afterEach(async () => {
  await rm(dir, { recursive: true, force: true });
});

const resorts: Resort[] = [getResort("are")!, getResort("salen")!];
const seasons = [2023, 2024];

function run(load: (resortId: string, startYear: number) => OpenMeteoArchiveResponse | null) {
  return buildDataset({
    resorts,
    seasons,
    load: async (id, year) => load(id, year),
    model: "era5",
    thresholdCm: 15,
    dataDir: path.join(dir, "data"),
    now: () => new Date("2026-12-05T10:00:00Z"),
  });
}

describe("buildDataset", () => {
  it("skriver datan när alla säsonger är godkända", async () => {
    const result = await run((_, year) => fakeSeasonResponse(year));
    expect(result.errors).toEqual([]);
    expect(result.changed).toBe(true);
    expect((await readdir(path.join(dir, "data", "weekly"))).sort()).toEqual(["are.json", "salen.json"]);
  });

  it("skriver inget när ett svar innehåller negativa snövärden", async () => {
    const result = await run((id, year) =>
      fakeSeasonResponse(year, id === "salen" && year === 2024 ? (i) => (i === 100 ? -1 : 0.1) : undefined),
    );
    expect(result.errors).toEqual([expect.stringMatching(/^salen 2024\/25: .*negativa/)]);
    expect(result.changed).toBe(false);
    expect(existsSync(path.join(dir, "data"))).toBe(false);
  });

  it("skriver inget när en säsong saknas i cachen", async () => {
    const result = await run((id, year) => (id === "are" && year === 2023 ? null : fakeSeasonResponse(year)));
    expect(result.errors).toEqual(["are 2023/24: saknas i cachen"]);
    expect(existsSync(path.join(dir, "data"))).toBe(false);
  });

  it("för vidare varningar utan att stoppa", async () => {
    const result = await run((_, year) => fakeSeasonResponse(year, (i) => (i === 100 ? 40 : 0.1)));
    expect(result.errors).toEqual([]);
    expect(result.warnings).toHaveLength(4);
    expect(result.changed).toBe(true);
  });
});
