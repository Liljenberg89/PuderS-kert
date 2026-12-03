import { TIME_ZONE_BY_COUNTRY } from "./constants";
import { resorts } from "./resorts";
import type { Resort } from "./schemas";

/** Höjden som snön mäts på: avrundat snitt av dal- och topphöjd. */
export function measurementElevation(resort: Resort): number {
  return Math.round((resort.baseElevation + resort.topElevation) / 2);
}

export function timeZoneOf(resort: Resort): string {
  return TIME_ZONE_BY_COUNTRY[resort.country];
}

const byId = new Map(resorts.map((resort) => [resort.id, resort]));

export function getResort(id: string): Resort | undefined {
  return byId.get(id);
}
