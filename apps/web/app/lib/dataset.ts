import {
  getResort,
  type DatasetMeta,
  type ResortWeeklyFile,
} from "@pudersakert/core";

export interface Dataset {
  /** null innan data:build har körts. */
  meta: DatasetMeta | null;
  /** Veckodata per ort-id. Bara kända orter tas med. */
  files: ReadonlyMap<string, ResortWeeklyFile>;
}

/**
 * Bygger datasetet från importerade JSON-moduler. Datan valideras mot zod-schemana av
 * dataset.test.ts i `npm run check`, så här görs bara en typomvandling (zod hålls borta
 * från klientbunten).
 */
export function createDataset(
  weekly: Record<string, unknown>,
  meta: Record<string, unknown>,
): Dataset {
  const files = new Map<string, ResortWeeklyFile>();
  for (const value of Object.values(weekly)) {
    const file = value as ResortWeeklyFile;
    if (getResort(file.resortId)) files.set(file.resortId, file);
  }
  const [metaValue] = Object.values(meta);
  return { meta: (metaValue as DatasetMeta | undefined) ?? null, files };
}

// Statisk import vid bygget: all data blir en hashad chunk som prerender och klient läser synkront.
export const dataset: Dataset = createDataset(
  import.meta.glob("../../../../data/weekly/*.json", {
    eager: true,
    import: "default",
  }),
  import.meta.glob("../../../../data/meta.json", {
    eager: true,
    import: "default",
  }),
);
