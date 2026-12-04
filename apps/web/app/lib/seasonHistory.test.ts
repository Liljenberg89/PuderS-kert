import {
  makeWeekRange,
  powderSafety,
  SEASON_COUNTS,
  type SeasonWeek,
} from "@pudersakert/core";
import { describe, expect, it } from "vitest";
import { fixtureFile } from "../test-utils/fixtures";
import { winterHistory } from "./seasonHistory";

const powder = (w: SeasonWeek, s: number) =>
  (w === 8 && s % 3 !== 1) || (w === 9 && s === 1) ? 1 : 0;

describe("winterHistory", () => {
  it("listar vintrarna äldst först med puder per vinter", () => {
    const file = fixtureFile("st-anton", { seasons: 5, powder });
    expect(winterHistory(file, makeWeekRange(8, 8)!, 5)).toEqual([
      { season: "2020/21", powder: true },
      { season: "2021/22", powder: false },
      { season: "2022/23", powder: true },
      { season: "2023/24", powder: true },
      { season: "2024/25", powder: false },
    ]);
  });

  it("stämmer med powderSafety, även med ofullständiga veckor och intervall", () => {
    const file = fixtureFile("st-anton", { seasons: 20, powder });
    file.seasons[3]!.incompleteWeeks = [8];
    file.seasons[12]!.incompleteWeeks = [9];
    for (const range of [makeWeekRange(8, 8)!, makeWeekRange(8, 9)!]) {
      for (const count of SEASON_COUNTS) {
        const history = winterHistory(file, range, count);
        const safety = powderSafety(file, range, count);
        expect(history).toHaveLength(safety.seasons);
        expect(history.filter((w) => w.powder)).toHaveLength(safety.hits);
      }
    }
  });
});
