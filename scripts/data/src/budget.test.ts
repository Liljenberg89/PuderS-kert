import { describe, expect, it } from "vitest";
import { pruneUsage, waitTimeMs, type Limits, type UsageEntry } from "./budget";

const limits: Limits = { perMinute: 600, perHour: 5000, perDay: 9000 };
const NOW = 1_000_000_000_000;

function used(weight: number, msAgo: number): UsageEntry {
  return { at: NOW - msAgo, weight };
}

describe("waitTimeMs", () => {
  it("väntar inte när det finns utrymme", () => {
    expect(waitTimeMs([used(100, 1000)], NOW, 15, limits)).toBe(0);
  });

  it("håller minst 1 s mellan anrop", () => {
    expect(waitTimeMs([used(1, 200)], NOW, 15, limits)).toBe(800);
  });

  it("väntar tills minutfönstret har utrymme under 90 %", () => {
    // 530 + 15 > 540 (90 % av 600). Det äldsta anropet (30 s sedan) faller ur om 30 s.
    const usage = [used(300, 30_000), used(230, 10_000)];
    expect(waitTimeMs(usage, NOW, 15, limits)).toBe(30_000);
  });

  it("väntar på timfönstret", () => {
    const usage = [used(4490, 50 * 60_000)];
    expect(waitTimeMs(usage, NOW, 15, limits)).toBe(10 * 60_000);
  });

  it("ger Infinity när dygnsgränsen är nådd så länge det dröjer mer än en timme", () => {
    const usage = Array.from({ length: 10 }, (_, i) => used(850, (2 + i) * 3_600_000));
    expect(waitTimeMs(usage, NOW, 15, limits)).toBe(Infinity);
  });
});

describe("pruneUsage", () => {
  it("tar bort poster i framtiden (klockan har hoppat)", () => {
    expect(pruneUsage([used(5, -3_600_000), used(2, 1000)], NOW)).toEqual([used(2, 1000)]);
  });

  it("tar bort poster äldre än 24 timmar", () => {
    const usage = [used(1, 25 * 3_600_000), used(2, 1000)];
    expect(pruneUsage(usage, NOW)).toEqual([used(2, 1000)]);
  });
});
