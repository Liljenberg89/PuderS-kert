import type { Safety, WeekRange } from "@pudersakert/core";

/** "v.8" eller "v.51–2". */
export function formatWeeks(range: WeekRange): string {
  return range.start === range.end
    ? `v.${range.start}`
    : `v.${range.start}–${range.end}`;
}

/**
 * Vintrar med puder: "9 av 10 vintrar". `form` "count" ger "9 av 10" (när rubriken redan säger
 * "vintrar") och "short" ger "9/10" (smal tabell med jämförelse).
 */
export function formatSafety(
  safety: Safety,
  form: "full" | "count" | "short" = "full",
): string {
  if (safety.ratio === null) return "Data saknas";
  if (form === "short") return `${safety.hits}/${safety.seasons}`;
  if (form === "count") return `${safety.hits} av ${safety.seasons}`;
  return `${safety.hits} av ${safety.seasons} ${safety.seasons === 1 ? "vinter" : "vintrar"}`;
}

export function formatCm(cm: number | null): string {
  return cm === null ? "–" : `${Math.round(cm)} cm`;
}

export type SafetyStep = 1 | 2 | 3 | 4 | 5;

/** Färgsteg för pudersäkerhet i femtedelar: 0–19 % → 1 … 80–100 % → 5. */
export function safetyStep(ratio: number): SafetyStep {
  return Math.min(5, Math.floor(ratio * 5) + 1) as SafetyStep;
}

/** Om-sidans avsnitt "Så läser du siffrorna", som startsidan och ortsidan länkar till. */
export const ABOUT_NUMBERS_ID = "sa-laser-du-siffrorna";
export const ABOUT_NUMBERS_PATH = `/om#${ABOUT_NUMBERS_ID}`;
