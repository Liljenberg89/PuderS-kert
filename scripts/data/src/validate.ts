import { seasonDateRange, type HourlySnowfall } from "@pudersakert/core";
import { LEAD_DAYS } from "./openMeteo";

const DAY_S = 86_400;
const HOUR_S = 3600;

/** Mer än så här på en timme är ovanligt nog för en varning, men stoppar inte. */
export const SUSPICIOUS_HOURLY_CM = 30;

export interface ValidationResult {
  errors: string[];
  warnings: string[];
}

/**
 * Semantisk kontroll av en hämtad säsong. Fel stoppar skrivningen av data/.
 * Strukturen (enhet, UTC, sammanhängande tid) kontrolleras redan av svarsschemat.
 */
export function validateSeason(series: HourlySnowfall, startYear: number): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const { values, firstHourEndUtc } = series;

  const { first, last } = seasonDateRange(startYear);
  const requiredStart = Date.parse(`${first}T00:00Z`) / 1000 - LEAD_DAYS * DAY_S;
  const requiredEnd = Date.parse(`${last}T00:00Z`) / 1000 + 23 * HOUR_S;
  const lastHourEnd = firstHourEndUtc + (values.length - 1) * HOUR_S;
  if (firstHourEndUtc > requiredStart || lastHourEnd < requiredEnd) {
    errors.push(
      `Serien täcker inte säsongen: ${iso(firstHourEndUtc)}–${iso(lastHourEnd)}, ` +
        `krävs ${iso(requiredStart)}–${iso(requiredEnd)}`,
    );
  }

  const present = values.filter((v): v is number => v !== null);
  if (present.length === 0) {
    errors.push("Serien innehåller bara null");
    return { errors, warnings };
  }

  const negative = present.filter((v) => v < 0).length;
  if (negative > 0) errors.push(`${negative} negativa snövärden`);

  if (present.every((v) => v === 0)) errors.push("0 cm snö under hela säsongen");

  const suspicious = present.filter((v) => v > SUSPICIOUS_HOURLY_CM).length;
  if (suspicious > 0) warnings.push(`${suspicious} timmar med mer än ${SUSPICIOUS_HOURLY_CM} cm`);

  return { errors, warnings };
}

function iso(unixSeconds: number): string {
  return new Date(unixSeconds * 1000).toISOString().slice(0, 16) + "Z";
}
