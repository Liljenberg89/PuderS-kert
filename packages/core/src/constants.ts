/** Säsongens veckor i säsongsordning: v.40–52, sedan v.1–17. Vecka 53 slås ihop med 52. */
export const SEASON_WEEKS = [
  40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 1, 2, 3, 4, 5, 6, 7, 8, 9,
  10, 11, 12, 13, 14, 15, 16, 17,
] as const;

export type SeasonWeek = (typeof SEASON_WEEKS)[number];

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
