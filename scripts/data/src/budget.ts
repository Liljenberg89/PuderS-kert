/** Ett gjort anrop: tidpunkt (ms) och vikt. Sparas i usage.json så att gränserna gäller över omstarter. */
export interface UsageEntry {
  at: number;
  weight: number;
}

export interface Limits {
  perMinute: number;
  perHour: number;
  perDay: number;
}

/** Open-Meteos gratisgränser per IP. perDay sänks med --max-weight för marginal. */
export const FREE_LIMITS: Limits = { perMinute: 600, perHour: 5000, perDay: 10_000 };

/** Andel av gränsen vi tillåter oss att använda. */
export const HEADROOM = 0.9;

/** Längre väntan än så här avbryter körningen i stället (kör igen senare). */
export const MAX_WAIT_MS = 3_600_000;

/** Minsta tid mellan två anrop. */
export const MIN_INTERVAL_MS = 1000;

const MINUTE = 60_000;
const HOUR = 3_600_000;
const DAY = 86_400_000;

/** Behåller poster från de senaste 24 timmarna. Poster i framtiden (klockan har hoppat) tas bort. */
export function pruneUsage(usage: readonly UsageEntry[], now: number): UsageEntry[] {
  return usage.filter((entry) => entry.at > now - DAY && entry.at <= now);
}

/** Väntetid tills `weight` ryms i ett fönster, eller Infinity om den aldrig ryms. */
function waitForWindow(
  usage: readonly UsageEntry[],
  now: number,
  weight: number,
  windowMs: number,
  limit: number,
): number {
  const cap = limit * HEADROOM;
  if (weight > cap) return Infinity;
  const inWindow = usage.filter((e) => e.at > now - windowMs).sort((a, b) => a.at - b.at);
  let used = inWindow.reduce((sum, e) => sum + e.weight, 0);
  for (const entry of inWindow) {
    if (used + weight <= cap) break;
    used -= entry.weight;
    if (used + weight <= cap) return entry.at + windowMs - now;
  }
  return 0;
}

/**
 * Hur länge vi måste vänta innan ett anrop med `weight` får göras, så att vi håller oss
 * under 90 % av gränserna per minut, timme och dygn, med minst 1 s mellan anrop. Infinity om väntan är över en timme.
 */
export function waitTimeMs(
  usage: readonly UsageEntry[],
  now: number,
  weight: number,
  limits: Limits,
): number {
  const lastAt = usage.reduce((latest, e) => Math.max(latest, e.at), -Infinity);
  const wait = Math.max(
    lastAt + MIN_INTERVAL_MS - now,
    waitForWindow(usage, now, weight, MINUTE, limits.perMinute),
    waitForWindow(usage, now, weight, HOUR, limits.perHour),
    waitForWindow(usage, now, weight, DAY, limits.perDay),
  );
  return wait > MAX_WAIT_MS ? Infinity : wait;
}
