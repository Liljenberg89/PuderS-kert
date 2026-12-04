import { addDays, seasonDateRange, type HourlySnowfall } from "@pudersakert/core";
import { z } from "zod";

export const ARCHIVE_ENDPOINT = "https://archive-api.open-meteo.com/v1/archive";

const HOUR_S = 3600;

/** Dagar före måndag v.40 som hämtas, för återblicken i 24-timmarsfönstren och UTC-förskjutningen. */
export const LEAD_DAYS = 2;

const MAX_HOURS = 8000;

export interface SeasonRequest {
  lat: number;
  lon: number;
  /** Mäthöjd i m ö.h., eller "nan" för att stänga av Open-Meteos nedskalning. */
  elevation: number | "nan";
  /** Open-Meteo-modell, t.ex. "era5". Låses i T11. */
  model: string;
  startYear: number;
}

/** Variabler per timme. Upp till 10 variabler kostar som ett anrop hos Open-Meteo. */
export const HOURLY_VARIABLES = ["snowfall", "temperature_2m"] as const;

/**
 * URL för en orts säsong: snöfall och temperatur per timme i GMT med unixtid.
 * API:ts `timezone` hanterar inte sommartid, så konvertering till lokal tid görs i core.
 */
export function buildUrl(request: SeasonRequest): URL {
  const { first, last } = seasonDateRange(request.startYear);
  const url = new URL(ARCHIVE_ENDPOINT);
  url.searchParams.set("latitude", String(request.lat));
  url.searchParams.set("longitude", String(request.lon));
  url.searchParams.set("elevation", String(request.elevation));
  url.searchParams.set("start_date", addDays(first, -LEAD_DAYS));
  url.searchParams.set("end_date", last);
  url.searchParams.set("hourly", HOURLY_VARIABLES.join(","));
  url.searchParams.set("models", request.model);
  url.searchParams.set("timezone", "GMT");
  url.searchParams.set("timeformat", "unixtime");
  return url;
}

export const OpenMeteoArchiveResponseSchema = z
  .object({
    latitude: z.number(),
    longitude: z.number(),
    /** Rutnätscellens höjd, eller begärd höjd när nedskalning används. */
    elevation: z.number(),
    utc_offset_seconds: z.literal(0),
    timezone: z.string(),
    hourly_units: z.object({
      time: z.literal("unixtime"),
      snowfall: z.literal("cm"),
      temperature_2m: z.literal("°C"),
    }),
    hourly: z.object({
      // En säsong är ca 5 100 timmar. Taket skyddar mot orimligt stora svar.
      time: z.array(z.number().int()).min(1).max(MAX_HOURS),
      snowfall: z.array(z.number().nullable()).max(MAX_HOURS),
      // Rimlighetsintervall: skyddar mot korrupt data, inte bara mot fel typ.
      temperature_2m: z.array(z.number().min(-90).max(60).nullable()).max(MAX_HOURS),
    }),
  })
  .refine((r) => r.hourly.time.length === r.hourly.snowfall.length, {
    message: "time och snowfall har olika längd",
  })
  .refine((r) => r.hourly.time.length === r.hourly.temperature_2m.length, {
    message: "time och temperature_2m har olika längd",
  })
  .refine((r) => r.hourly.time.every((t, i) => i === 0 || t - r.hourly.time[i - 1]! === HOUR_S), {
    message: "Tidsserien är inte sammanhängande i steg om en timme",
  });

export type OpenMeteoArchiveResponse = z.infer<typeof OpenMeteoArchiveResponseSchema>;

/**
 * Open-Meteos snöfall vid tid t gäller timmen som slutar vid t. Temperaturen är ett ögonblicksvärde
 * vid t, vilket räcker för medeltemperatur per dygn och vecka.
 */
export function toHourlySnowfall(response: OpenMeteoArchiveResponse): HourlySnowfall {
  return {
    firstHourEndUtc: response.hourly.time[0]!,
    values: response.hourly.snowfall,
    temperatureC: response.hourly.temperature_2m,
  };
}
