import type { Safety, WeekRange } from "@pudersakert/core";

/** "v.8" eller "v.51–2". */
export function formatWeeks(range: WeekRange): string {
  return range.start === range.end
    ? `v.${range.start}`
    : `v.${range.start}–${range.end}`;
}

/** "9 av 10 år", eller "9/10" i kort form. */
export function formatSafety(safety: Safety, short = false): string {
  if (safety.ratio === null) return "Data saknas";
  return short
    ? `${safety.hits}/${safety.seasons}`
    : `${safety.hits} av ${safety.seasons} år`;
}

export function formatCm(cm: number | null): string {
  return cm === null ? "–" : `${Math.round(cm)} cm`;
}

export type SafetyStep = 1 | 2 | 3 | 4 | 5;

/** Färgsteg för pudersäkerhet i femtedelar: 0–19 % → 1 … 80–100 % → 5. */
export function safetyStep(ratio: number): SafetyStep {
  return Math.min(5, Math.floor(ratio * 5) + 1) as SafetyStep;
}
