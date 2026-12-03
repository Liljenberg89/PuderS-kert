import {
  measurementElevation,
  OPEN_METEO_MODEL,
  POWDER_THRESHOLD_CM,
  resorts,
  timeZoneOf,
} from "@pudersakert/core";
import { DatasetMetaSchema, ResortWeeklyFileSchema } from "@pudersakert/core/schemas";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { DATA_DIR } from "./config";

const weeklyDir = path.join(DATA_DIR, "weekly");
const readJson = (file: string): unknown => JSON.parse(readFileSync(file, "utf8"));

// Hoppar bara över när data/ saknas helt (innan första hämtningen). Finns data/ måste allt stämma.
describe.skipIf(!existsSync(DATA_DIR))("data/", () => {
  it("meta.json validerar och har gränsen och modellen från koden", () => {
    const meta = DatasetMetaSchema.parse(readJson(path.join(DATA_DIR, "meta.json")));
    expect(meta.powderThresholdCm).toBe(POWDER_THRESHOLD_CM);
    expect(meta.source.model).toBe(OPEN_METEO_MODEL);
  });

  it("har exakt en datafil per ort", () => {
    const files = readdirSync(weeklyDir).sort();
    expect(files).toEqual(resorts.map((r) => `${r.id}.json`).sort());
  });

  it.each(resorts.map((r) => [r.id, r] as const))("%s validerar och mätpunkten stämmer med ortfilen", (id, resort) => {
    const file = ResortWeeklyFileSchema.parse(readJson(path.join(weeklyDir, `${id}.json`)));
    const meta = DatasetMetaSchema.parse(readJson(path.join(DATA_DIR, "meta.json")));
    expect(file.resortId).toBe(id);
    expect(file.measuredAt).toMatchObject({
      lat: resort.lat,
      lon: resort.lon,
      elevation: measurementElevation(resort),
      timeZone: timeZoneOf(resort),
    });
    expect(file.seasons.map((s) => s.season)).toEqual(meta.seasons);
  });
});
