import { resorts } from "../data/resorts";
import { fetchWeeklyAverageSnowfall } from "./weeklySnowfall";

const WARM_YEARS = [10];
const CONCURRENCY = 2;
const DELAY_MS = 1000;

export async function warmCache() {
  for (const years of WARM_YEARS) {
    for (let i = 0; i < resorts.length; i += CONCURRENCY) {
      const chunk = resorts.slice(i, i + CONCURRENCY);
      await Promise.all(
        chunk.map((resort) =>
          fetchWeeklyAverageSnowfall(
            resort.latitude,
            resort.longitude,
            years,
          ).catch((err) => {
            console.error(`Cache warm failed for ${resort.id}:`, err);
          }),
        ),
      );
      if (i + CONCURRENCY < resorts.length) {
        await new Promise((resolve) => setTimeout(resolve, DELAY_MS));
      }
    }
  }
  console.log("Cache warmed for all resorts.");
}
