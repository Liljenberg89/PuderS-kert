import { describe, expect, it } from "vitest";
import { SEASON_WEEKS } from "./index";

describe("SEASON_WEEKS", () => {
  it("har 30 veckor från v.40 till v.17 i säsongsordning", () => {
    expect(SEASON_WEEKS).toHaveLength(30);
    expect(SEASON_WEEKS[0]).toBe(40);
    expect(SEASON_WEEKS[12]).toBe(52);
    expect(SEASON_WEEKS[13]).toBe(1);
    expect(SEASON_WEEKS.at(-1)).toBe(17);
  });

  it("innehåller varje vecka exakt en gång och aldrig v.53", () => {
    expect(new Set(SEASON_WEEKS).size).toBe(30);
    expect(SEASON_WEEKS).not.toContain(53);
  });
});
