const ARCHIVE_URL = "https://archive-api.open-meteo.com/v1/archive";

export interface DailySnowfall {
  date: string;
  snowfallCm: number;
}

const MAX_RETRIES = 3;

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function fetchHistoricalSnowfall(
  latitude: number,
  longitude: number,
  startDate: string,
  endDate: string,
): Promise<DailySnowfall[]> {
  const url = new URL(ARCHIVE_URL);
  url.searchParams.set("latitude", String(latitude));
  url.searchParams.set("longitude", String(longitude));
  url.searchParams.set("start_date", startDate);
  url.searchParams.set("end_date", endDate);
  url.searchParams.set("daily", "snowfall_sum");
  url.searchParams.set("timezone", "auto");

  let lastStatus = 0;
  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    const response = await fetch(url);
    if (response.ok) {
      const data = (await response.json()) as {
        daily: { time: string[]; snowfall_sum: number[] };
      };
      return data.daily.time.map((date, i) => ({
        date,
        snowfallCm: data.daily.snowfall_sum[i],
      }));
    }

    lastStatus = response.status;
    if (response.status !== 429 || attempt === MAX_RETRIES) {
      break;
    }
    await sleep(500 * 2 ** attempt);
  }

  throw new Error(`Open-Meteo request failed: ${lastStatus}`);
}
