import { describe, expect, it } from "vitest";
import {
  COUNTRIES,
  getResort,
  measurementElevation,
  resorts,
  timeZoneOf,
} from "./index";
import { ResortListSchema, ResortSchema } from "./schemas";

describe("resorts", () => {
  it("innehåller 40 orter som validerar mot ResortListSchema", () => {
    expect(resorts).toHaveLength(40);
    expect(() => ResortListSchema.parse(resorts)).not.toThrow();
  });

  it("har unika id", () => {
    expect(new Set(resorts.map((r) => r.id)).size).toBe(resorts.length);
  });

  it("har orter från alla länder", () => {
    for (const country of COUNTRIES) {
      expect(resorts.some((r) => r.country === country)).toBe(true);
    }
  });

  it("innehåller de tio orterna som lades till i v2", () => {
    const added = [
      "lech-zuers",
      "obertauern",
      "engelberg",
      "andermatt",
      "la-grave",
      "les-arcs",
      "la-thuile",
      "alagna",
      "hemavan",
      "narvik",
    ];
    for (const id of added) expect(getResort(id)).toBeDefined();
  });
});

describe("ResortSchema", () => {
  const valid = {
    id: "test-ort",
    name: "Testort",
    country: "SE",
    region: "Jämtland",
    lat: 63,
    lon: 13,
    baseElevation: 400,
    topElevation: 1200,
  } as const;

  it("godkänner en giltig ort", () => {
    expect(ResortSchema.safeParse(valid).success).toBe(true);
  });

  it("avvisar topphöjd som inte är högre än dalhöjd", () => {
    expect(
      ResortSchema.safeParse({ ...valid, topElevation: 400 }).success,
    ).toBe(false);
  });

  it("avvisar id som inte är en slug", () => {
    expect(ResortSchema.safeParse({ ...valid, id: "Åre" }).success).toBe(false);
  });

  it("avvisar dubbletter i listan", () => {
    expect(ResortListSchema.safeParse([valid, valid]).success).toBe(false);
  });
});

describe("measurementElevation", () => {
  it("är avrundat snitt av dal- och topphöjd", () => {
    const are = getResort("are");
    expect(are).toBeDefined();
    if (!are) return;
    expect(measurementElevation(are)).toBe(
      Math.round((are.baseElevation + are.topElevation) / 2),
    );
    expect(
      measurementElevation({ ...are, baseElevation: 100, topElevation: 201 }),
    ).toBe(151);
  });
});

describe("timeZoneOf", () => {
  it("härleds från land", () => {
    const are = getResort("are");
    const chamonix = getResort("chamonix");
    if (!are || !chamonix) throw new Error("saknar testorter");
    expect(timeZoneOf(are)).toBe("Europe/Stockholm");
    expect(timeZoneOf(chamonix)).toBe("Europe/Paris");
  });
});

describe("getResort", () => {
  it("ger undefined för okänt id", () => {
    expect(getResort("finns-inte")).toBeUndefined();
  });
});
