import { describe, expect, it } from "vitest";
import { toHourlySnowfall } from "./openMeteo";
import { fakeSeasonResponse } from "./testing";
import { validateSeason } from "./validate";

function validate(snowfall?: (i: number) => number | null) {
  return validateSeason(toHourlySnowfall(fakeSeasonResponse(2024, snowfall)), 2024);
}

describe("validateSeason", () => {
  it("godkänner en normal säsong", () => {
    expect(validate()).toEqual({ errors: [], warnings: [] });
  });

  it("avvisar negativa värden", () => {
    expect(validate((i) => (i === 100 ? -1 : 0.1)).errors).toHaveLength(1);
  });

  it("avvisar 0 cm under hela säsongen", () => {
    expect(validate(() => 0).errors).toHaveLength(1);
  });

  it("avvisar en serie med bara null", () => {
    expect(validate(() => null).errors.length).toBeGreaterThan(0);
  });

  it("avvisar en serie som inte täcker säsongen", () => {
    const response = fakeSeasonResponse(2024);
    const short = {
      firstHourEndUtc: response.hourly.time[0]!,
      values: response.hourly.snowfall.slice(0, 24 * 30),
    };
    expect(validateSeason(short, 2024).errors).toHaveLength(1);
    const late = { firstHourEndUtc: response.hourly.time[0]! + 86_400, values: response.hourly.snowfall };
    expect(validateSeason(late, 2024).errors).toHaveLength(1);
  });

  it("varnar men godkänner över 30 cm på en timme", () => {
    const result = validate((i) => (i === 200 ? 35 : 0.1));
    expect(result.errors).toEqual([]);
    expect(result.warnings).toHaveLength(1);
  });
});
