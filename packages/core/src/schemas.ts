import { z } from "zod";
import { COUNTRIES, SEASON_WEEKS } from "./constants";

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
  max24hCm: z.number().min(0),
  totalCm: z.number().min(0),
  complete: z.boolean(),
});

export type WeeklyAggregate = z.infer<typeof WeeklyAggregateSchema>;
