import { DRY_POWDER_MAX_C, type Safety, type Weather } from "@pudersakert/core";

const MINUS = "\u2212";
const NBSP = "\u00a0";

/**
 * Temperatur i hela grader med riktigt minustecken och hårt mellanslag före enheten: "−8 °C",
 * "0 °C", "+2 °C". Plustecknet gör plusgrader omisskännliga, som i svenska väderrapporter.
 * `form` "short" ger "−8°" (smal tabell med jämförelse).
 */
export function formatTemp(
  celsius: number,
  form: "full" | "short" = "full",
): string {
  const rounded = Math.round(celsius);
  // Math.round(-0.4) ger -0, som annars skulle skrivas "−0".
  const sign = rounded < 0 ? MINUS : rounded > 0 ? "+" : "";
  const unit = form === "short" ? "°" : `${NBSP}°C`;
  return `${sign}${Math.abs(rounded)}${unit}`;
}

/** "Normalt −8 °C", eller null när temperatur saknas. */
export function formatTypicalTemp(celsius: number | null): string | null {
  return celsius === null ? null : `Normalt ${formatTemp(celsius)}`;
}

/** Gränsen för torrt puder i text: "−5 °C". */
export const DRY_POWDER_LIMIT_TEXT = formatTemp(DRY_POWDER_MAX_C);

export type PowderQualityId = "torrt" | "blandat" | "blotare";

export interface PowderQuality {
  id: PowderQualityId;
  /** I löptext, ranking och avläsning: "Oftast torrt puder". */
  label: string;
  /** I tabellen, under rubriken "Temperatur och puder": "torrt". */
  short: string;
  /** Lägsta andel torra puderdagar för nivån. */
  min: number;
}

/**
 * Hur pudret brukar vara, efter andelen puderdagar där snön föll vid högst DRY_POWDER_MAX_C.
 * Uppifrån och ned, första nivån vars `min` nås gäller.
 *   minst 70 %  oftast torrt: klart flest dagar med lätt, kall snö
 *   40–69 %     blandat: ungefär varannan gång
 *   under 40 %  oftast blötare: snön föll oftast strax under nollan eller varmare
 */
export const POWDER_QUALITIES: readonly PowderQuality[] = [
  { id: "torrt", label: "Oftast torrt puder", short: "torrt", min: 0.7 },
  {
    id: "blandat",
    label: "Både torrt och blötare snö",
    short: "blandat",
    min: 0.4,
  },
  { id: "blotare", label: "Oftast blötare snö", short: "blötare", min: 0 },
];

/**
 * Så många vintrar med puder krävs innan vi säger något om hur pudret brukar vara. Med en eller
 * två vintrar avgörs andelen av några enstaka dygn, och då är ordet mer gissning än statistik.
 */
export const MIN_POWDER_WINTERS_FOR_QUALITY = 3;

/**
 * Hur pudret brukar vara, eller null när det inte går att säga: inga puderdagar (`dryShare`
 * null) eller färre än MIN_POWDER_WINTERS_FOR_QUALITY vintrar med puder.
 */
export function powderQuality(
  weather: Pick<Weather, "dryShare">,
  safety: Pick<Safety, "hits">,
): PowderQuality | null {
  const { dryShare } = weather;
  if (dryShare === null || safety.hits < MIN_POWDER_WINTERS_FOR_QUALITY)
    return null;
  return POWDER_QUALITIES.find((q) => dryShare >= q.min) ?? null;
}
