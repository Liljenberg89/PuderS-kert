import { createHash } from "node:crypto";
import { mkdir, open, readFile, rename, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { z } from "zod";
import type { UsageEntry } from "./budget";
import {
  buildUrl,
  OpenMeteoArchiveResponseSchema,
  type OpenMeteoArchiveResponse,
  type SeasonRequest,
} from "./openMeteo";

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/** Hash av anropets alla parametrar. Ändrade koordinater, höjd eller modell ger ny cachefil. */
export function requestHash(request: SeasonRequest): string {
  const params = [...buildUrl(request).searchParams.entries()].sort(([a], [b]) => a.localeCompare(b));
  return createHash("sha256").update(JSON.stringify(params)).digest("hex").slice(0, 8);
}

export function cacheFile(root: string, resortId: string, request: SeasonRequest): string {
  // id blir en del av sökvägen. Bara slugs tillåts, så att inget kan hamna utanför cachen.
  if (!SLUG.test(resortId)) throw new Error(`Ogiltigt ort-id för cache: ${resortId}`);
  return path.join(root, resortId, `${request.startYear}-${requestHash(request)}.json`);
}

/** Skriver via en temporär fil och rename, så att ett avbrott aldrig lämnar en halv fil. */
async function writeAtomic(file: string, content: string): Promise<void> {
  await mkdir(path.dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.tmp`;
  try {
    await writeFile(tmp, content, "utf8");
    await rename(tmp, file);
  } finally {
    await rm(tmp, { force: true });
  }
}

/** Filens innehåll, eller null om filen inte finns. */
async function readText(file: string): Promise<string | null> {
  try {
    return await readFile(file, "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw error;
  }
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return undefined;
  }
}

const CachedSchema = z.object({
  fetchedAt: z.string(),
  url: z.string(),
  response: OpenMeteoArchiveResponseSchema,
});

/**
 * Cachat svar, eller null om det saknas eller är trasigt (t.ex. trunkerat efter ett avbrott).
 * Då hämtas det igen.
 */
export async function readCached(
  root: string,
  resortId: string,
  request: SeasonRequest,
): Promise<OpenMeteoArchiveResponse | null> {
  const text = await readText(cacheFile(root, resortId, request));
  if (text === null) return null;
  const parsed = CachedSchema.safeParse(parseJson(text));
  return parsed.success ? parsed.data.response : null;
}

export async function writeCached(
  root: string,
  resortId: string,
  request: SeasonRequest,
  response: OpenMeteoArchiveResponse,
): Promise<void> {
  const content = {
    fetchedAt: new Date().toISOString(),
    url: buildUrl(request).toString(),
    response,
  };
  await writeAtomic(cacheFile(root, resortId, request), JSON.stringify(content));
}

const UsageSchema = z.array(
  z.object({ at: z.number().int().nonnegative(), weight: z.number().positive().max(10_000) }),
);

/**
 * Förbrukningen hittills. En saknad fil betyder ingen förbrukning. En fil som finns men inte
 * går att läsa avbryter, så att budgeten aldrig nollställs i tysthet.
 */
export async function readUsage(root: string): Promise<UsageEntry[]> {
  const file = path.join(root, "usage.json");
  const text = await readText(file);
  if (text === null) return [];
  const parsed = UsageSchema.safeParse(parseJson(text));
  if (!parsed.success) {
    throw new Error(`${file} går inte att läsa. Kontrollera eller ta bort filen och försök igen.`);
  }
  return parsed.data;
}

export async function writeUsage(root: string, usage: readonly UsageEntry[]): Promise<void> {
  await writeAtomic(path.join(root, "usage.json"), JSON.stringify(usage));
}

/**
 * Lås så att bara en körning i taget använder cachen och budgeten. Returnerar en funktion
 * som släpper låset. Finns låset kvar efter en krasch tas filen bort för hand.
 */
export async function acquireLock(root: string): Promise<() => Promise<void>> {
  await mkdir(root, { recursive: true });
  const file = path.join(root, "lock");
  try {
    const handle = await open(file, "wx");
    await handle.writeFile(`${process.pid} ${new Date().toISOString()}\n`);
    await handle.close();
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "EEXIST") {
      throw new Error(`En annan körning pågår (${file}). Ta bort filen om ingen körning pågår.`, {
        cause: error,
      });
    }
    throw error;
  }
  return () => rm(file, { force: true });
}
