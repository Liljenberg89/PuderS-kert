import { describe, expect, it } from "vitest";
import {
  DRY_POWDER_LIMIT_TEXT,
  formatTemp,
  formatTypicalTemp,
  MIN_POWDER_WINTERS_FOR_QUALITY,
  powderQuality,
} from "./weather";

const MINUS = "−";
const NBSP = "\u00a0";

describe("formatTemp", () => {
  it("avrundar till hela grader med riktigt minustecken och mellanslag före °C", () => {
    expect(formatTemp(-8.2)).toBe(`${MINUS}8${NBSP}°C`);
    expect(formatTemp(-12.6)).toBe(`${MINUS}13${NBSP}°C`);
  });

  it("skriver plusgrader med plustecken och noll utan tecken", () => {
    expect(formatTemp(2.6)).toBe(`+3${NBSP}°C`);
    expect(formatTemp(-0.4)).toBe(`0${NBSP}°C`);
    expect(formatTemp(0.4)).toBe(`0${NBSP}°C`);
  });

  it("har en kort form för den smala tabellen", () => {
    expect(formatTemp(-8, "short")).toBe(`${MINUS}8°`);
  });

  it("skriver gränsen för torrt puder från core", () => {
    expect(DRY_POWDER_LIMIT_TEXT).toBe(`${MINUS}5${NBSP}°C`);
  });
});

describe("formatTypicalTemp", () => {
  it("säger vad det brukar vara, eller inget när temperatur saknas", () => {
    expect(formatTypicalTemp(-8)).toBe(`Normalt ${MINUS}8${NBSP}°C`);
    expect(formatTypicalTemp(null)).toBeNull();
  });
});

describe("powderQuality", () => {
  const enough = { hits: MIN_POWDER_WINTERS_FOR_QUALITY };

  it("delar in andelen torra puderdagar i tre ord", () => {
    expect(powderQuality({ dryShare: 1 }, enough)?.label).toBe(
      "Oftast torrt puder",
    );
    expect(powderQuality({ dryShare: 0.7 }, enough)?.id).toBe("torrt");
    expect(powderQuality({ dryShare: 0.69 }, enough)?.label).toBe(
      "Både torrt och blötare snö",
    );
    expect(powderQuality({ dryShare: 0.4 }, enough)?.id).toBe("blandat");
    expect(powderQuality({ dryShare: 0.39 }, enough)?.label).toBe(
      "Oftast blötare snö",
    );
    expect(powderQuality({ dryShare: 0 }, enough)?.id).toBe("blotare");
  });

  it("säger inget utan puderdagar eller med för få vintrar med puder", () => {
    expect(powderQuality({ dryShare: null }, { hits: 10 })).toBeNull();
    expect(
      powderQuality(
        { dryShare: 1 },
        { hits: MIN_POWDER_WINTERS_FOR_QUALITY - 1 },
      ),
    ).toBeNull();
  });
});
