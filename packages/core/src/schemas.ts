import { z } from "zod";
import { COUNTRIES, DATA_FORMAT_VERSION, SEASON_WEEKS } from "./constants";

export const ResortSchema = z
  .object({
    /** Slug som används i URL:en. Får aldrig ändras när den väl är publicerad. */
    id: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
    name: z.string().min(1),
    country: z.enum(COUNTRIES),
    region: z.string().min(1),
    lat: z.number().min(-90).max(90),
    lon: z.number().min(-180).max(180),
    /** m ö.h. för huvudbyns dalstation. */
    baseElevation: z.number().int(),
    /** m ö.h. för högsta liftstationen. */
    topElevation: z.number().int(),
  })
  .refine((r) => r.topElevation > r.baseElevation, {
    message: "topElevation måste vara högre än baseElevation",
    path: ["topElevation"],
  });

export type Resort = z.infer<typeof ResortSchema>;

export const ResortListSchema = z
  .array(ResortSchema)
  .superRefine((list, ctx) => {
    const seen = new Set<string>();
    list.forEach((resort, index) => {
      if (seen.has(resort.id)) {
        ctx.addIssue({
          code: "custom",
          message: `Dubblett-id: ${resort.id}`,
          path: [index, "id"],
        });
      }
      seen.add(resort.id);
    });
  });

/** Säsongsetikett, t.ex. "2024/25". Andra halvan måste vara året efter. */
export const SeasonLabelSchema = z.string().refine((label) => {
  const match = /^(\d{4})\/(\d{2})$/.exec(label);
  return match !== null && (Number(match[1]) + 1) % 100 === Number(match[2]);
}, "Ogiltig säsongsetikett");

export const SeasonWeekSchema = z.union(
  SEASON_WEEKS.map((week) => z.literal(week)),
);

/** Aggregat för en ort, en säsong och en vecka. */
export const WeeklyAggregateSchema = z.object({
  season: SeasonLabelSchema,
  week: SeasonWeekSchema,
  /** 0–14: v.52 kan innehålla v.53. */
  powderDays: z.number().int().min(0).max(14),
  /** Puderdagar där snön föll vid högst DRY_POWDER_MAX_C. */
  dryPowderDays: z.number().int().min(0).max(14),
  max24hCm: z.number().min(0),
  totalCm: z.number().min(0),
  /** Veckans medeltemperatur i °C, eller null om temperatur saknas. */
  meanTempC: z.number().min(-90).max(60).nullable(),
  complete: z.boolean(),
});

export type WeeklyAggregate = z.infer<typeof WeeklyAggregateSchema>;

const weekColumn = z.array(z.number().int().min(0)).length(SEASON_WEEKS.length);

/** En säsong för en ort i kolumnformat: index i varje array motsvarar SEASON_WEEKS. */
const dayColumn = z
  .array(z.number().int().min(0).max(14))
  .length(SEASON_WEEKS.length);

export const SeasonRowSchema = z
  .object({
    season: SeasonLabelSchema,
    powderDays: dayColumn,
    dryPowderDays: dayColumn,
    max24hCm: weekColumn,
    totalCm: weekColumn,
    /** Medeltemperatur per vecka, avrundad till hela °C. */
    meanTempC: z
      .array(z.number().int().min(-90).max(60).nullable())
      .length(SEASON_WEEKS.length),
    /** Veckor med luckor i timdatan. Deras värden används aldrig i måtten. */
    incompleteWeeks: z.array(SeasonWeekSchema),
  })
  .refine(
    (row) => row.dryPowderDays.every((dry, i) => dry <= row.powderDays[i]!),
    "dryPowderDays kan inte vara fler än powderDays",
  );

export type SeasonRow = z.infer<typeof SeasonRowSchema>;

/** data/weekly/<resortId>.json, format v2. */
export const ResortWeeklyFileSchema = z.object({
  formatVersion: z.literal(DATA_FORMAT_VERSION),
  resortId: z.string().min(1),
  /** Var datan faktiskt hämtades. Jämförs med ortfilen för att upptäcka inaktuell data. */
  measuredAt: z.object({
    lat: z.number(),
    lon: z.number(),
    elevation: z.number().int(),
    gridElevation: z.number(),
    timeZone: z.string().min(1),
  }),
  weeks: z
    .array(SeasonWeekSchema)
    .refine(
      (weeks) =>
        weeks.length === SEASON_WEEKS.length &&
        weeks.every((w, i) => w === SEASON_WEEKS[i]),
      "weeks måste vara SEASON_WEEKS i säsongsordning",
    ),
  seasons: z
    .array(SeasonRowSchema)
    .refine(
      (rows) =>
        rows.every((row, i) => i === 0 || rows[i - 1]!.season < row.season),
      "Säsongerna måste vara unika och sorterade",
    ),
});

export type ResortWeeklyFile = z.infer<typeof ResortWeeklyFileSchema>;

/** data/meta.json, format v2. */
export const DatasetMetaSchema = z.object({
  formatVersion: z.literal(DATA_FORMAT_VERSION),
  generatedAt: z.iso.datetime(),
  powderThresholdCm: z.number().positive(),
  seasons: z.array(SeasonLabelSchema),
  source: z.object({
    provider: z.string().min(1),
    endpoint: z.url(),
    model: z.string().min(1),
    variable: z.string().min(1),
    unit: z.string().min(1),
    license: z.string().min(1),
    attributionUrl: z.url(),
  }),
  elevationRule: z.string().min(1),
});

export type DatasetMeta = z.infer<typeof DatasetMetaSchema>;
