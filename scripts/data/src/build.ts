import { seasonLabel, type Resort, type SeasonStartYear } from "@pudersakert/core";
import { ResortWeeklyFileSchema } from "@pudersakert/core/schemas";
import type { ResortWeeklyFile } from "@pudersakert/core";
import { aggregateResort, type SeasonInput } from "./aggregate";
import { toHourlySnowfall, type OpenMeteoArchiveResponse } from "./openMeteo";
import { validateSeason } from "./validate";
import { buildMeta, writeDataset } from "./write";

export interface BuildInput {
  resorts: readonly Resort[];
  seasons: readonly SeasonStartYear[];
  /** Cachat svar för en ort och säsong, eller null om det saknas. */
  load: (resortId: string, startYear: SeasonStartYear) => Promise<OpenMeteoArchiveResponse | null>;
  model: string;
  thresholdCm: number;
  dataDir: string;
  now: () => Date;
}

export interface BuildResult {
  errors: string[];
  warnings: string[];
  /** Sant om data/ skrevs om. */
  changed: boolean;
}

/**
 * Validerar och aggregerar alla orter × säsonger och skriver data/. Vid minsta fel
 * (saknad säsong, valideringsfel) skrivs ingenting.
 */
export async function buildDataset(input: BuildInput): Promise<BuildResult> {
  const errors: string[] = [];
  const warnings: string[] = [];
  const files: ResortWeeklyFile[] = [];

  for (const resort of input.resorts) {
    const valid: SeasonInput[] = [];
    for (const startYear of input.seasons) {
      const where = `${resort.id} ${seasonLabel(startYear)}`;
      const response = await input.load(resort.id, startYear);
      if (!response) {
        errors.push(`${where}: saknas i cachen`);
        continue;
      }
      const result = validateSeason(toHourlySnowfall(response), startYear);
      errors.push(...result.errors.map((e) => `${where}: ${e}`));
      warnings.push(...result.warnings.map((w) => `${where}: ${w}`));
      if (result.errors.length === 0) valid.push({ startYear, response });
    }
    if (valid.length === input.seasons.length) {
      files.push(ResortWeeklyFileSchema.parse(aggregateResort(resort, valid, input.thresholdCm)));
    }
  }

  if (errors.length > 0) return { errors, warnings, changed: false };
  const meta = buildMeta({ seasons: input.seasons, model: input.model, thresholdCm: input.thresholdCm });
  const { changed } = await writeDataset(input.dataDir, files, meta, input.now());
  return { errors, warnings, changed };
}
