#!/usr/bin/env node
// Läser av hur mycket av planens användningsgränser som är använt, för auto-pilot.sh --borta.
// Hanteras centralt av samma-skrot. Ändringar görs där.
//
//   node scripts/usage-probe.mjs           skriver JSON: {"known":true,"session":{"pct":42,"resets":"3pm"},"week":{...},"max":42}
//   node scripts/usage-probe.mjs --debug   skriver också den råa texten från /usage (för felsökning)
//
// Källan är Claude Codes eget /usage-kommando, kört icke-interaktivt (`claude -p /usage`). Det är ett lokalt
// kommando och anropar inte modellen. Formatet är text och kan ändras mellan versioner av Claude Code. Går det
// inte att tolka blir svaret {"known":false}, och loopen faller då tillbaka på att vänta vid gränsen.
// CLAUDE_USAGE_CMD kan peka på ett annat kommando (används av testerna).
import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";

const SESSION_RE = /(current session|session limit|5[- ]?hour|five[- ]?hour)/i;
const WEEK_RE = /(current week|week|7[- ]?day|seven[- ]?day)/i;
// Rubriker för block som också innehåller procent men inte är gränser (andelar, cache, kostnad).
const OTHER_RE = /(attribution|recommendation|loops|usage by model|prompt cache|estimated cost|usage credits|spend|extra usage)/i;
const PCT_RE = /(\d{1,3}(?:[.,]\d+)?)\s*%\s*(used|använt|förbrukat)/i;
const RESET_RE = /^\s*(?:resets?|återställs|nollställs)\s+(.+?)\s*$/i;
// Färgkoder (ESC [ … m). ESC byggs med fromCharCode, eftersom no-control-regex annars fäller filen i projektens lint.
const ANSI_RE = new RegExp(`${String.fromCharCode(27)}\\[[0-9;]*m`, "g");

/** Tolkar texten från /usage. Ren funktion, så att den går att testa. */
export function parseUsage(text) {
  const lines = String(text).replace(ANSI_RE, "").split(/\r?\n/);
  const result = { known: false, session: null, week: null, max: null };
  let ctx = null;
  for (const line of lines) {
    const pct = line.match(PCT_RE);
    // En rubrikrad byter sammanhang. Står procenten på samma rad som rubriken räknas den till rubriken.
    if (OTHER_RE.test(line)) ctx = null;
    else if (SESSION_RE.test(line)) ctx = "session";
    else if (WEEK_RE.test(line)) ctx = "week";
    if (pct && ctx) {
      const value = Number(pct[1].replace(",", "."));
      if (value >= 0 && value <= 100) {
        // Veckogränsen kan visas per modell (alla modeller, Opus, Sonnet …). Den högsta är den som stoppar först.
        if (!result[ctx] || value > result[ctx].pct) result[ctx] = { pct: value, resets: result[ctx]?.resets ?? null };
      }
    }
    const reset = line.match(RESET_RE);
    if (reset && ctx && result[ctx]) result[ctx].resets = reset[1];
  }
  const values = [result.session?.pct, result.week?.pct].filter((v) => typeof v === "number");
  if (values.length) {
    result.known = true;
    result.max = Math.max(...values);
  }
  return result;
}

function readUsageText() {
  const custom = process.env.CLAUDE_USAGE_CMD;
  const [cmd, ...args] = custom ? ["sh", "-c", custom] : ["claude", "-p", "/usage"];
  return execFileSync(cmd, args, { encoding: "utf8", timeout: 90_000, stdio: ["ignore", "pipe", "pipe"], maxBuffer: 4 * 1024 * 1024 });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const debug = process.argv.includes("--debug");
  let text;
  try {
    text = readUsageText();
  } catch (err) {
    text = `${err.stdout ?? ""}${err.stderr ?? ""}`;
    if (debug) process.stderr.write(`Kommandot misslyckades: ${err.message}\n`);
  }
  if (debug) process.stderr.write(`--- rå text från /usage ---\n${text}\n--- slut ---\n`);
  process.stdout.write(JSON.stringify(parseUsage(text)) + "\n");
}
