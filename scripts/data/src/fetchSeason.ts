import { MAX_WAIT_MS } from "./budget";
import { OpenMeteoArchiveResponseSchema, type OpenMeteoArchiveResponse } from "./openMeteo";

export interface FetchDeps {
  fetch: (url: URL) => Promise<Response>;
  sleep: (ms: number) => Promise<void>;
  /** Anropas före varje försök, så att även misslyckade anrop räknas i budgeten. */
  onAttempt?: () => Promise<void>;
}

/**
 * Open-Meteos gräns är nådd för en längre tid (dygns- eller timgräns, eller Retry-After
 * över en timme). Körningen ska stoppa snyggt och fortsätta senare från cachen.
 */
export class QuotaExceededError extends Error {
  constructor(limit: "dygnsgräns" | "timgräns" | "begärda väntetid", detail: string) {
    super(`Open-Meteos ${limit} är nådd: ${detail}`);
    this.name = "QuotaExceededError";
  }
}

export const MAX_ATTEMPTS = 6;
const BACKOFF_BASE_MS = 30_000;
const MAX_REASON_LENGTH = 200;

/** Text från API:t hamnar i loggar (även i CI). Kontrolltecken tas bort och längden begränsas. */
function sanitize(text: string): string {
  // eslint-disable-next-line no-control-regex -- just kontrolltecken ska bort
  return text.replace(/[\u0000-\u001f\u007f]+/g, " ").slice(0, MAX_REASON_LENGTH);
}

async function reasonOf(response: Response): Promise<string> {
  const text = await response.text();
  try {
    const body = JSON.parse(text) as { reason?: unknown };
    return sanitize(typeof body.reason === "string" ? body.reason : text);
  } catch {
    return sanitize(text);
  }
}

function retryAfterMs(response: Response): number | null {
  const seconds = Number(response.headers.get("Retry-After"));
  return Number.isFinite(seconds) && seconds > 0 ? seconds * 1000 : null;
}

/** Ett försök: svaret, eller ett fel som ska försökas igen efter `waitMs`. */
type Attempt =
  | { kind: "ok"; data: OpenMeteoArchiveResponse }
  | { kind: "retry"; message: string; waitMs: number | null };

async function attemptOnce(url: URL, deps: FetchDeps): Promise<Attempt> {
  await deps.onAttempt?.();
  let response: Response;
  try {
    response = await deps.fetch(url);
  } catch (error) {
    // Nätverksfel och timeout försöks igen. En ny körning fortsätter ändå från cachen.
    const message = error instanceof Error ? error.message : String(error);
    return { kind: "retry", message: `Nätverksfel: ${sanitize(message)}`, waitMs: null };
  }

  if (response.ok) {
    const parsed = OpenMeteoArchiveResponseSchema.safeParse(await response.json());
    if (!parsed.success) {
      throw new Error(`Svaret följer inte schemat: ${parsed.error.issues[0]?.message ?? ""}`);
    }
    return { kind: "ok", data: parsed.data };
  }

  const reason = await reasonOf(response);
  if (response.status === 429 && /daily/i.test(reason)) {
    throw new QuotaExceededError("dygnsgräns", reason);
  }
  if (response.status === 429 && /hourly/i.test(reason)) {
    throw new QuotaExceededError("timgräns", reason);
  }
  if (response.status !== 429 && response.status < 500) {
    throw new Error(`Open-Meteo svarade ${response.status}: ${reason}`);
  }
  const waitMs = retryAfterMs(response);
  if (waitMs !== null && waitMs > MAX_WAIT_MS) {
    throw new QuotaExceededError(
      "begärda väntetid",
      `Retry-After ${Math.round(waitMs / 1000)} s (${reason})`,
    );
  }
  return { kind: "retry", message: `${response.status}: ${reason}`, waitMs };
}

/**
 * Hämtar och validerar ett svar. 429, 5xx och nätverksfel försöks igen med Retry-After eller
 * exponentiell backoff (30 s, 60 s, …), högst 6 försök. Dygns- och timgräns stoppar direkt.
 * Andra fel avbryter.
 */
export async function fetchSeason(url: URL, deps: FetchDeps): Promise<OpenMeteoArchiveResponse> {
  let lastMessage = "";
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const result = await attemptOnce(url, deps);
    if (result.kind === "ok") return result.data;
    lastMessage = result.message;
    if (attempt === MAX_ATTEMPTS - 1) break;
    await deps.sleep(result.waitMs ?? BACKOFF_BASE_MS * 2 ** attempt);
  }
  throw new Error(`Open-Meteo svarade inte efter ${MAX_ATTEMPTS} försök (${lastMessage})`);
}
