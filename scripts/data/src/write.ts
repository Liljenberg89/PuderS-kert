import {
  DATA_FORMAT_VERSION,
  seasonLabel,
  type DatasetMeta,
  type ResortWeeklyFile,
  type SeasonStartYear,
} from "@pudersakert/core";
import { mkdir, readdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { ARCHIVE_ENDPOINT } from "./openMeteo";

export type MetaWithoutTime = Omit<DatasetMeta, "generatedAt">;

export function buildMeta(input: {
  seasons: readonly SeasonStartYear[];
  model: string;
  thresholdCm: number;
}): MetaWithoutTime {
  return {
    formatVersion: DATA_FORMAT_VERSION,
    powderThresholdCm: input.thresholdCm,
    seasons: input.seasons.map(seasonLabel),
    source: {
      provider: "Open-Meteo",
      endpoint: ARCHIVE_ENDPOINT,
      model: input.model,
      variable: "snowfall, temperature_2m",
      unit: "cm, °C",
      license: "CC BY 4.0",
      attributionUrl: "https://open-meteo.com/",
    },
    elevationRule: "round((baseElevation + topElevation) / 2)",
  };
}

/** Deterministisk JSON med en säsong per rad, för små diffar i git. */
export function serializeResortFile(file: ResortWeeklyFile): string {
  const head = {
    formatVersion: file.formatVersion,
    resortId: file.resortId,
    measuredAt: {
      lat: file.measuredAt.lat,
      lon: file.measuredAt.lon,
      elevation: file.measuredAt.elevation,
      gridElevation: file.measuredAt.gridElevation,
      timeZone: file.measuredAt.timeZone,
    },
    weeks: file.weeks,
  };
  const lines = Object.entries(head).map(([key, value]) => `  ${JSON.stringify(key)}: ${JSON.stringify(value)},`);
  const rows = file.seasons.map((row) =>
    JSON.stringify({
      season: row.season,
      powderDays: row.powderDays,
      dryPowderDays: row.dryPowderDays,
      max24hCm: row.max24hCm,
      totalCm: row.totalCm,
      meanTempC: row.meanTempC,
      incompleteWeeks: row.incompleteWeeks,
    }),
  );
  return `{\n${lines.join("\n")}\n  "seasons": [\n${rows.map((r) => `    ${r}`).join(",\n")}\n  ]\n}\n`;
}

function serializeMeta(meta: MetaWithoutTime, generatedAt: string): string {
  const { formatVersion, ...rest } = meta;
  return `${JSON.stringify({ formatVersion, generatedAt, ...rest }, null, 2)}\n`;
}

/** Läser en fil med LF-radslut, så att en utcheckning med CRLF (Windows) räknas som oförändrad. */
async function readIfExists(file: string): Promise<string | null> {
  try {
    return (await readFile(file, "utf8")).replace(/\r\n/g, "\n");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw error;
  }
}

/** Sant om data/weekly/ redan innehåller exakt dessa filer med exakt detta innehåll. */
async function weeklyUnchanged(weeklyDir: string, contents: Map<string, string>): Promise<boolean> {
  let existing: string[];
  try {
    existing = await readdir(weeklyDir);
  } catch {
    return false;
  }
  if (existing.length !== contents.size) return false;
  for (const [name, text] of contents) {
    if ((await readIfExists(path.join(weeklyDir, name))) !== text) return false;
  }
  return true;
}

function generatedAtOf(metaText: string | null): string | null {
  if (metaText === null) return null;
  try {
    const value = (JSON.parse(metaText) as { generatedAt?: unknown }).generatedAt;
    return typeof value === "string" ? value : null;
  } catch {
    return null;
  }
}

/**
 * Skriver data/weekly/<id>.json och data/meta.json. Är innehållet oförändrat skrivs inget och
 * generatedAt behålls. Annars byggs weekly/ i en tmp-katalog som sedan ersätter den gamla.
 */
export async function writeDataset(
  dataDir: string,
  files: readonly ResortWeeklyFile[],
  meta: MetaWithoutTime,
  now: Date,
): Promise<{ changed: boolean }> {
  const weeklyDir = path.join(dataDir, "weekly");
  const metaFile = path.join(dataDir, "meta.json");
  const contents = new Map(files.map((file) => [`${file.resortId}.json`, serializeResortFile(file)]));

  const metaText = await readIfExists(metaFile);
  const previousTime = generatedAtOf(metaText);
  const unchanged =
    previousTime !== null &&
    metaText === serializeMeta(meta, previousTime) &&
    (await weeklyUnchanged(weeklyDir, contents));
  if (unchanged) return { changed: false };

  const tmpDir = path.join(dataDir, `.weekly-${process.pid}.tmp`);
  const oldDir = path.join(dataDir, `.weekly-${process.pid}.old`);
  const tmpMeta = `${metaFile}.${process.pid}.tmp`;
  let movedOld = false;
  let swapped = false;
  try {
    await mkdir(tmpDir, { recursive: true });
    for (const [name, text] of contents) await writeFile(path.join(tmpDir, name), text, "utf8");
    await rename(weeklyDir, oldDir).then(
      () => {
        movedOld = true;
      },
      (error: NodeJS.ErrnoException) => {
        if (error.code !== "ENOENT") throw error;
      },
    );
    await rename(tmpDir, weeklyDir);
    swapped = true;
    await writeFile(tmpMeta, serializeMeta(meta, now.toISOString().replace(/\.\d{3}Z$/, "Z")), "utf8");
    await rename(tmpMeta, metaFile);
  } catch (error) {
    // Återställ den gamla weekly/ så att ett fel aldrig lämnar data/ trasig eller halvskriven.
    if (swapped) await rm(weeklyDir, { recursive: true, force: true });
    if (movedOld) await rename(oldDir, weeklyDir);
    throw error;
  } finally {
    await rm(tmpDir, { recursive: true, force: true });
    await rm(oldDir, { recursive: true, force: true });
    await rm(tmpMeta, { force: true });
  }
  return { changed: true };
}
