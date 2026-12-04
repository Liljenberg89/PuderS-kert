import { describe, expect, it } from "vitest";
import { buildUrl, OpenMeteoArchiveResponseSchema, toHourlySnowfall } from "./openMeteo";
import { fakeSeasonResponse } from "./testing";

describe("buildUrl", () => {
  const url = buildUrl({ lat: 63.3998, lon: 13.0803, elevation: 827, model: "era5", startYear: 2024 });

  it("hämtar från måndag v.40 − 2 dagar till söndag v.17 i UTC", () => {
    expect(url.searchParams.get("start_date")).toBe("2024-09-28");
    expect(url.searchParams.get("end_date")).toBe("2025-04-27");
  });

  it("ber om snöfall per timme i GMT med unixtid, höjd och låst modell", () => {
    expect(url.origin + url.pathname).toBe("https://archive-api.open-meteo.com/v1/archive");
    expect(url.searchParams.get("hourly")).toBe("snowfall,temperature_2m");
    expect(url.searchParams.get("timezone")).toBe("GMT");
    expect(url.searchParams.get("timeformat")).toBe("unixtime");
    expect(url.searchParams.get("elevation")).toBe("827");
    expect(url.searchParams.get("models")).toBe("era5");
    expect(url.searchParams.get("latitude")).toBe("63.3998");
    expect(url.searchParams.get("longitude")).toBe("13.0803");
  });

  it("stänger av nedskalning med elevation=nan", () => {
    const nan = buildUrl({ lat: 1, lon: 1, elevation: "nan", model: "era5", startYear: 2024 });
    expect(nan.searchParams.get("elevation")).toBe("nan");
  });
});

describe("OpenMeteoArchiveResponseSchema", () => {
  it("godkänner ett giltigt svar", () => {
    expect(OpenMeteoArchiveResponseSchema.safeParse(fakeSeasonResponse(2024)).success).toBe(true);
  });

  it("avvisar annan tidszon än UTC, fel enhet, olika längd och hål i tidsserien", () => {
    const valid = fakeSeasonResponse(2024);
    const parse = (value: unknown) => OpenMeteoArchiveResponseSchema.safeParse(value).success;
    expect(parse({ ...valid, utc_offset_seconds: 3600 })).toBe(false);
    expect(parse({ ...valid, hourly_units: { ...valid.hourly_units, snowfall: "mm" } })).toBe(false);
    expect(parse({ ...valid, hourly_units: { ...valid.hourly_units, temperature_2m: "°F" } })).toBe(false);
    expect(parse({ ...valid, hourly: { ...valid.hourly, temperature_2m: [1] } })).toBe(false);
    expect(parse({ ...valid, hourly: { ...valid.hourly, snowfall: [1] } })).toBe(false);
    const gap = [...valid.hourly.time];
    gap[10] = gap[10]! + 60;
    expect(parse({ ...valid, hourly: { ...valid.hourly, time: gap } })).toBe(false);
  });
});

describe("toHourlySnowfall", () => {
  it("låter första värdet sluta vid första tidsstämpeln", () => {
    const response = fakeSeasonResponse(2024);
    const series = toHourlySnowfall(response);
    expect(series.firstHourEndUtc).toBe(response.hourly.time[0]);
    expect(series.values).toHaveLength(response.hourly.time.length);
  });
});
