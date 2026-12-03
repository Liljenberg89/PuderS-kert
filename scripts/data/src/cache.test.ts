import { mkdir, mkdtemp, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  acquireLock,
  cacheFile,
  readCached,
  readUsage,
  requestHash,
  writeCached,
  writeUsage,
} from "./cache";
import type { SeasonRequest } from "./openMeteo";
import { fakeSeasonResponse } from "./testing";

const request: SeasonRequest = { lat: 63.4, lon: 13.08, elevation: 827, model: "era5", startYear: 2024 };
let root: string;

beforeEach(async () => {
  root = await mkdtemp(path.join(tmpdir(), "pudersakert-cache-"));
});

afterEach(async () => {
  await rm(root, { recursive: true, force: true });
});

describe("requestHash", () => {
  it("är 8 hex-tecken och stabil", () => {
    expect(requestHash(request)).toMatch(/^[0-9a-f]{8}$/);
    expect(requestHash({ ...request })).toBe(requestHash(request));
  });

  it("ändras när koordinater, höjd eller modell ändras", () => {
    const base = requestHash(request);
    expect(requestHash({ ...request, lat: 63.5 })).not.toBe(base);
    expect(requestHash({ ...request, elevation: 900 })).not.toBe(base);
    expect(requestHash({ ...request, model: "era5_land" })).not.toBe(base);
  });
});

describe("cacheFile", () => {
  it("lägger filen under orten och säsongen", () => {
    const file = cacheFile(root, "are", request);
    expect(path.relative(root, file)).toBe(path.join("are", `2024-${requestHash(request)}.json`));
  });

  it("vägrar ort-id som inte är en slug", () => {
    expect(() => cacheFile(root, "../utanför", request)).toThrow();
  });
});

describe("readCached och writeCached", () => {
  it("läser tillbaka det som skrivits, utan att lämna temporära filer", async () => {
    const response = fakeSeasonResponse(2024);
    expect(await readCached(root, "are", request)).toBeNull();
    await writeCached(root, "are", request, response);
    expect(await readCached(root, "are", request)).toEqual(response);
    expect(await readdir(path.join(root, "are"))).toHaveLength(1);
  });

  it("ger null för ändrade parametrar", async () => {
    await writeCached(root, "are", request, fakeSeasonResponse(2024));
    expect(await readCached(root, "are", { ...request, elevation: 900 })).toBeNull();
  });
});

describe("readUsage och writeUsage", () => {
  it("ger tom lista utan fil och läser tillbaka det som skrivits", async () => {
    expect(await readUsage(root)).toEqual([]);
    await writeUsage(root, [{ at: 1, weight: 2 }]);
    expect(await readUsage(root)).toEqual([{ at: 1, weight: 2 }]);
  });
});

describe("trasiga filer", () => {
  it("behandlar en trasig cachefil som cachemiss", async () => {
    const file = cacheFile(root, "are", request);
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, '{"trunkerad', "utf8");
    expect(await readCached(root, "are", request)).toBeNull();
  });

  it("avbryter när usage.json finns men inte går att läsa, i stället för att nollställa budgeten", async () => {
    await writeFile(path.join(root, "usage.json"), "{}", "utf8");
    await expect(readUsage(root)).rejects.toThrow(/usage\.json/);
    await writeFile(path.join(root, "usage.json"), "inte json", "utf8");
    await expect(readUsage(root)).rejects.toThrow(/usage\.json/);
  });
});

describe("acquireLock", () => {
  it("släpper bara in en körning i taget", async () => {
    const release = await acquireLock(root);
    await expect(acquireLock(root)).rejects.toThrow(/annan körning/i);
    await release();
    const again = await acquireLock(root);
    await again();
  });
});
