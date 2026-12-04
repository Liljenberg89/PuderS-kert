import { getResort } from "@pudersakert/core";
import { mkdtemp, readdir, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { aggregateResort } from "./aggregate";
import { fakeSeasonResponse, snowAt } from "./testing";
import { buildMeta, writeDataset } from "./write";

// Filsystemet är en gräns: här simuleras att Windows håller ett filhandtag (EPERM) när
// tmp-katalogen ska byta plats med den gamla weekly/.
const failing = vi.hoisted(() => ({ renameFrom: null as RegExp | null }));
vi.mock("node:fs/promises", async (importOriginal) => {
  const actual = await importOriginal<typeof import("node:fs/promises")>();
  return {
    ...actual,
    rename: async (from: string, to: string) => {
      if (failing.renameFrom?.test(from)) {
        throw Object.assign(new Error("EPERM: operation not permitted"), { code: "EPERM" });
      }
      return actual.rename(from, to);
    },
  };
});

let dir: string;
beforeEach(async () => {
  failing.renameFrom = null;
  dir = await mkdtemp(path.join(tmpdir(), "pudersakert-rollback-"));
});
afterEach(async () => {
  await rm(dir, { recursive: true, force: true });
});

const meta = buildMeta({ seasons: [2024], model: "era5", thresholdCm: 15 });

function fileFor(dumpCm: number) {
  const snow = dumpCm > 0 ? snowAt(2024, "2025-02-19T10:00Z", dumpCm, 0.1) : undefined;
  return aggregateResort(getResort("are")!, [{ startYear: 2024, response: fakeSeasonResponse(2024, snow) }], 15);
}

describe("writeDataset vid fel", () => {
  it.each([
    ["tmp-katalogen inte kan flyttas på plats", /\.weekly-\d+\.tmp$/],
    ["meta.json inte kan bytas ut", /meta\.json\.\d+\.tmp$/],
  ])("återställer den gamla datan när %s", async (_, renameFrom) => {
    await writeDataset(dir, [fileFor(0)], meta, new Date("2026-12-05T10:00:00Z"));
    const weeklyBefore = await readFile(path.join(dir, "weekly", "are.json"), "utf8");
    const metaBefore = await readFile(path.join(dir, "meta.json"), "utf8");

    failing.renameFrom = renameFrom;
    await expect(writeDataset(dir, [fileFor(22)], meta, new Date("2026-12-06T10:00:00Z"))).rejects.toThrow(
      "EPERM",
    );

    expect(await readFile(path.join(dir, "weekly", "are.json"), "utf8")).toBe(weeklyBefore);
    expect(await readFile(path.join(dir, "meta.json"), "utf8")).toBe(metaBefore);
    expect((await readdir(dir)).sort()).toEqual(["meta.json", "weekly"]);
  });
});
