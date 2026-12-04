/** Version av filformatet i data/. Höjs när formatet ändras, och läsare och skrivare ändras i samma commit. */
export const DATA_FORMAT_VERSION = 2;

/** Säsongens veckor i säsongsordning: v.40–52, sedan v.1–17. Vecka 53 slås ihop med 52. */
export const SEASON_WEEKS = [
  40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 1, 2, 3, 4, 5, 6, 7, 8, 9,
  10, 11, 12, 13, 14, 15, 16, 17,
] as const;

export type SeasonWeek = (typeof SEASON_WEEKS)[number];

/**
 * Gräns för puderdag: minst så här många cm på 24 timmar i följd, där minst hälften föll samma dygn.
 * Kalibreras mot riktig data i T12 innan den låses.
 */
export const POWDER_THRESHOLD_CM = 15;

/**
 * Torrt puder: en puderdag där snön föll vid högst så här många grader i snitt (viktat med snöfallet).
 * Lätt, torr snö kräver kyla. Nära noll blir den tung och blöt.
 */
export const DRY_POWDER_MAX_C = -5;

/** Veckan som visas när ingen vecka valts och det inte är säsong. */
export const FALLBACK_WEEK: SeasonWeek = 8;

/** Perioder (antal säsonger bakåt) som användaren kan välja. */
export const SEASON_COUNTS = [5, 10, 20] as const;

export type SeasonCount = (typeof SEASON_COUNTS)[number];

export const DEFAULT_SEASON_COUNT: SeasonCount = 20;

export const COUNTRIES = ["SE", "NO", "AT", "FR", "CH", "IT"] as const;

export type Country = (typeof COUNTRIES)[number];

/** IANA-tidszon per land. Alla orter i ett land delar tidszon, så inget eget fält behövs per ort. */
export const TIME_ZONE_BY_COUNTRY: Readonly<Record<Country, string>> = {
  SE: "Europe/Stockholm",
  NO: "Europe/Oslo",
  AT: "Europe/Vienna",
  FR: "Europe/Paris",
  CH: "Europe/Zurich",
  IT: "Europe/Rome",
};

/**
 * Open-Meteo-modell för all historik. Låst efter experimentet i T11, se ADR 0002.
 * ERA5-snöfall, med ERA5-Lands finare temperatur för nedskalning till mäthöjden.
 */
export const OPEN_METEO_MODEL = "era5_seamless";
