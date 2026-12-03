import { seasonDateRange } from "@pudersakert/core";
import type { OpenMeteoArchiveResponse } from "./openMeteo";

const DAY_S = 86_400;
const HOUR_S = 3600;

/** Ett svar från Open-Meteo som täcker en säsong så som skriptet hämtar den. Bara för tester. */
export function fakeSeasonResponse(
  startYear: number,
  snowfall: (index: number) => number | null = () => 0.1,
): OpenMeteoArchiveResponse {
  const { first, last } = seasonDateRange(startYear);
  const start = Date.parse(`${first}T00:00Z`) / 1000 - 2 * DAY_S;
  const end = Date.parse(`${last}T00:00Z`) / 1000 + 23 * HOUR_S;
  const time: number[] = [];
  for (let t = start; t <= end; t += HOUR_S) time.push(t);
  return {
    latitude: 63.4,
    longitude: 13.1,
    elevation: 874,
    utc_offset_seconds: 0,
    timezone: "GMT",
    hourly_units: { time: "unixtime", snowfall: "cm" },
    hourly: { time, snowfall: time.map((_, i) => snowfall(i)) },
  };
}
