import { DatasetMetaSchema, ResortWeeklyFileSchema } from "@pudersakert/core/schemas";
import { getResort } from "@pudersakert/core";
import { mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { aggregateResort } from "./aggregate";
import { buildMeta, serializeResortFile, writeDataset } from "./write";
import { fakeSeasonResponse, snowAt } from "./testing";

let dir: string;
beforeEach(async () => {
  dir = await mkdtemp(path.join(tmpdir(), "pudersakert-write-"));
});
afterEach(async () => {
  await rm(dir, { recursive: true, force: true });
});

function fileFor(id: string, dumpCm = 0) {
  const snow = dumpCm > 0 ? snowAt(2024, "2025-02-19T10:00Z", dumpCm, 0.1) : undefined;
  return aggregateResort(getResort(id)!, [{ startYear: 2024, response: fakeSeasonResponse(2024, snow) }], 15);
}

const meta = buildMeta({ seasons: [2024], model: "era5", thresholdCm: 15 });
const T1 = new Date("2026-12-05T10:12:00.123Z");
const T2 = new Date("2026-12-06T08:00:00Z");

async function readMeta() {
  return DatasetMetaSchema.parse(JSON.parse(await readFile(path.join(dir, "meta.json"), "utf8")));
}

describe("serializeResortFile", () => {
  it("skriver en säsong per rad och kan läsas tillbaka", () => {
    const file = aggregateResort(
      getResort("are")!,
      [2022, 2023, 2024].map((y) => ({ startYear: y, response: fakeSeasonResponse(y) })),
      15,
    );
    const text = serializeResortFile(file);
    expect(ResortWeeklyFileSchema.parse(JSON.parse(text))).toEqual(file);
    expect(text.split("\n").filter((line) => line.includes('"season"'))).toHaveLength(3);
    expect(text.endsWith("}\n")).toBe(true);
  });
});

describe("buildMeta", () => {
  it("ger metadata med säsongsetiketter och källan", () => {
    expect(meta.seasons).toEqual(["2024/25"]);
    expect(meta.source.model).toBe("era5");
    expect(meta.powderThresholdCm).toBe(15);
  });
});

describe("writeDataset", () => {
  it("skriver en fil per ort och meta.json som validerar", async () => {
    expect(await writeDataset(dir, [fileFor("are"), fileFor("salen")], meta, T1)).toEqual({ changed: true });
    expect((await readdir(path.join(dir, "weekly"))).sort()).toEqual(["are.json", "salen.json"]);
    expect((await readMeta()).generatedAt).toBe("2026-12-05T10:12:00Z");
    expect((await readdir(dir)).sort()).toEqual(["meta.json", "weekly"]);
  });

  it("är stabil vid omkörning: samma data ger samma filer och samma generatedAt", async () => {
    await writeDataset(dir, [fileFor("are")], meta, T1);
    const before = await readFile(path.join(dir, "weekly", "are.json"), "utf8");
    expect(await writeDataset(dir, [fileFor("are")], meta, T2)).toEqual({ changed: false });
    expect(await readFile(path.join(dir, "weekly", "are.json"), "utf8")).toBe(before);
    expect((await readMeta()).generatedAt).toBe("2026-12-05T10:12:00Z");
  });

  it("uppdaterar generatedAt när ett aggregat ändras", async () => {
    await writeDataset(dir, [fileFor("are")], meta, T1);
    expect(await writeDataset(dir, [fileFor("are", 22)], meta, T2)).toEqual({ changed: true });
    expect((await readMeta()).generatedAt).toBe("2026-12-06T08:00:00Z");
  });

  it("tar bort filer för orter som inte längre finns", async () => {
    await writeDataset(dir, [fileFor("are"), fileFor("salen")], meta, T1);
    await writeDataset(dir, [fileFor("are")], meta, T2);
    expect(await readdir(path.join(dir, "weekly"))).toEqual(["are.json"]);
  });
  it("räknar filer med CRLF-radslut (utcheckning på Windows) som oförändrade", async () => {
    await writeDataset(dir, [fileFor("are")], meta, T1);
    for (const file of [path.join(dir, "meta.json"), path.join(dir, "weekly", "are.json")]) {
      await writeFile(file, (await readFile(file, "utf8")).replace(/\n/g, "\r\n"), "utf8");
    }
    expect(await writeDataset(dir, [fileFor("are")], meta, T2)).toEqual({ changed: false });
    expect((await readMeta()).generatedAt).toBe("2026-12-05T10:12:00Z");
  });
});
