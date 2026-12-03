import { getResort } from "@pudersakert/core";
import { describe, expect, it } from "vitest";
import { formatReport, REPORT_THRESHOLDS, resortReport } from "./report";
import { fakeSeasonResponse, snowAt } from "./testing";

const are = getResort("are")!;
// En dump på 22 cm i v.8 varje säsong, inget annat snöfall.
const seasons = [
  { startYear: 2023, response: fakeSeasonResponse(2023, snowAt(2023, "2024-02-21T10:00Z", 22)) },
  { startYear: 2024, response: fakeSeasonResponse(2024, snowAt(2024, "2025-02-19T10:00Z", 22)) },
];

describe("resortReport", () => {
  const report = resortReport(are, seasons);

  it("visar begärd höjd mot svarets höjd och antal säsonger", () => {
    expect(report).toMatchObject({ resortId: "are", requestedElevation: 827, gridElevation: 874, seasonCount: 2 });
  });

  it("räknar median, veckoandel och v.8-andel per gräns", () => {
    expect(report.stats.map((s) => s.thresholdCm)).toEqual([...REPORT_THRESHOLDS]);
    const at15 = report.stats.find((s) => s.thresholdCm === 15)!;
    expect(at15.medianPowderDays).toBe(1);
    expect(at15.weekShare).toBeCloseTo(1 / 30);
    expect(at15.week8Share).toBe(1);
    const at25 = report.stats.find((s) => s.thresholdCm === 25)!;
    expect(at25).toMatchObject({ medianPowderDays: 0, weekShare: 0, week8Share: 0 });
  });
});

describe("formatReport", () => {
  it("ger en rad per ort med höjder och procent", () => {
    const text = formatReport([resortReport(are, seasons)]);
    expect(text).toMatch(/are.*827.*874/);
    expect(text).toMatch(/100 %/);
    expect(text).toMatch(/Alla orter/);
  });
});
