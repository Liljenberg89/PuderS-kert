import { describe, expect, it } from "vitest";
import {
  isoWeekOf,
  lastCompletedSeason,
  parseSeasonLabel,
  seasonDateRange,
  seasonLabel,
  seasonOf,
  seasonWeekIndex,
} from "./index";

describe("isoWeekOf", () => {
  it.each([
    ["2024-12-30", 2025, 1],
    ["2021-01-03", 2020, 53],
    ["2026-12-03", 2026, 49],
    ["2025-04-27", 2025, 17],
    ["2025-01-01", 2025, 1],
  ])("%s → ISO-år %i vecka %i", (date, isoYear, week) => {
    expect(isoWeekOf(date)).toEqual({ isoYear, week });
  });
});

describe("seasonOf", () => {
  it("räknar 2024-12-30 (ISO 2025 v.1) till säsong 2024/25", () => {
    expect(seasonOf("2024-12-30")).toEqual({ startYear: 2024, week: 1 });
  });

  it("räknar v.40 till säsongen som börjar samma år", () => {
    expect(seasonOf("2024-09-30")).toEqual({ startYear: 2024, week: 40 });
  });

  it("slår ihop v.53 med v.52", () => {
    expect(seasonOf("2020-12-31")).toEqual({ startYear: 2020, week: 52 });
  });

  it("räknar v.17 med men inte v.18 eller v.39", () => {
    expect(seasonOf("2025-04-27")).toEqual({ startYear: 2024, week: 17 });
    expect(seasonOf("2025-04-28")).toBeNull();
    expect(seasonOf("2024-09-29")).toBeNull();
  });
});

describe("seasonLabel och parseSeasonLabel", () => {
  it("formaterar och tolkar etiketter", () => {
    expect(seasonLabel(2024)).toBe("2024/25");
    expect(seasonLabel(2009)).toBe("2009/10");
    expect(seasonLabel(1999)).toBe("1999/00");
    expect(parseSeasonLabel("2024/25")).toBe(2024);
    expect(parseSeasonLabel("1999/00")).toBe(1999);
  });

  it("avvisar ogiltiga etiketter", () => {
    expect(parseSeasonLabel("2024/26")).toBeNull();
    expect(parseSeasonLabel("2024-25")).toBeNull();
    expect(parseSeasonLabel("24/25")).toBeNull();
  });
});

describe("seasonDateRange", () => {
  it("går från måndag v.40 till söndag v.17", () => {
    expect(seasonDateRange(2024)).toEqual({
      first: "2024-09-30",
      last: "2025-04-27",
    });
    expect(seasonDateRange(2020)).toEqual({
      first: "2020-09-28",
      last: "2021-05-02",
    });
  });
});

describe("lastCompletedSeason", () => {
  it("ger 2025/26 den 2026-12-03", () => {
    expect(lastCompletedSeason("2026-12-03")).toBe(2025);
  });

  it("räknar en säsong som avslutad först 7 dagar efter söndag v.17", () => {
    // Säsong 2024/25 slutar söndag 2025-04-27.
    expect(lastCompletedSeason("2025-05-03")).toBe(2023);
    expect(lastCompletedSeason("2025-05-04")).toBe(2024);
  });

  it("räknar inte den pågående säsongen", () => {
    expect(lastCompletedSeason("2026-02-15")).toBe(2024);
  });
});

describe("seasonWeekIndex", () => {
  it("ger plats i säsongsordning", () => {
    expect(seasonWeekIndex(40)).toBe(0);
    expect(seasonWeekIndex(52)).toBe(12);
    expect(seasonWeekIndex(1)).toBe(13);
    expect(seasonWeekIndex(17)).toBe(29);
  });
});
