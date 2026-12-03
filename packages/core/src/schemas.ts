import { z } from "zod";
import { COUNTRIES } from "./constants";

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
