const meters = new Intl.NumberFormat("sv-SE");

/** "1 304 m" med svensk tusentalsavgränsare. */
export function formatElevation(m: number): string {
  return `${meters.format(m)} m`;
}
