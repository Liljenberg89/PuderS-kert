import path from "node:path";
import { fileURLToPath } from "node:url";

/** Repots rot, oberoende av varifrån skriptet startas. */
export const REPO_ROOT = fileURLToPath(new URL("../../../", import.meta.url));

/** Rådata från Open-Meteo. Ligger i .gitignore. "v1" höjs om cacheformatet ändras. */
export const CACHE_ROOT = path.join(REPO_ROOT, ".cache", "open-meteo", "v1");

/** Antal säsonger som hämtas. Webben visar 5, 10 eller 20 av dem. */
export const SEASON_COUNT = 20;

/**
 * Open-Meteo-modell. "Best Match" blandar modeller över tid och ger en ohomogen serie,
 * så modellen låses. Preliminär tills experimentet i T11 är gjort.
 */
export const OPEN_METEO_MODEL = "era5_seamless";

/** Standardgräns för viktade anrop per dygn, med marginal under Open-Meteos 10 000. */
export const DEFAULT_MAX_WEIGHT_PER_DAY = 9000;

/** Genererad data som committas. */
export const DATA_DIR = path.join(REPO_ROOT, "data");

/** Kalibreringsrapporter. Ligger i .gitignore. */
export const REPORTS_DIR = path.join(REPO_ROOT, ".cache", "reports");
