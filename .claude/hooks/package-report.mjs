// Beroendegranskning: node .claude/hooks/package-report.mjs <paket>[@version] ...
// Körs av security-agenten innan ett paket installeras. Hanteras centralt av samma-skrot.
//
// Hämtar fakta från npm-registret och laddar ner paketets tarboll till minnet (inget skrivs till disk,
// inget körs). Kontrollerar checksumman mot registret och söker efter mönster som brukar finnas i skadlig kod.
// Träffar är inte fynd i sig: en byggverktyg-modul använder child_process av goda skäl. Det är agenten som bedömer.
import { createHash } from "node:crypto";
import { gunzipSync } from "node:zlib";
import { MIN_AGE_DAYS, REGISTRY, clean, packageFacts, parseSpec, summarize, trustedPackages } from "./npm-lib.mjs";

const MAX_TARBALL = 60 * 1024 * 1024;
const CODE_EXT = /\.(c?js|mjs|ts|cts|mts|jsx|tsx|sh|ps1|bat|cmd|py)$/i;
const BINARY_EXT = /\.(node|exe|dll|so|dylib|bin|wasm)$/i;

const PATTERNS = [
  ["kör program", /\bchild_process\b|\bexecSync\s*\(|\bspawnSync\s*\(|\bexecFile\s*\(/],
  ["dynamisk kod", /\beval\s*\(|\bnew\s+Function\s*\(|\bvm\.runIn/],
  ["nätverk", /\bhttps?\.(request|get)\s*\(|\bfetch\s*\(\s*["'`]https?:|\bnet\.connect\b|\bdns\.(resolve|lookup)\b|\bWebSocket\s*\(/],
  ["läser miljövariabler i klump", /JSON\.stringify\s*\(\s*process\.env\s*\)|Object\.(keys|entries)\s*\(\s*process\.env\s*\)/],
  ["känsliga sökvägar", /\.ssh\b|\.npmrc\b|\.aws[\\/]|\.gitconfig\b|id_rsa|["'`/\\]\.env\b|Login Data|keychain|wallet\.dat/i],
  ["förvanskad kod", /_0x[0-9a-f]{4,}|\\x[0-9a-f]{2}(\\x[0-9a-f]{2}){20,}/i],
  ["lång base64/hex-sträng", /["'`][A-Za-z0-9+/=]{300,}["'`]|["'`][0-9a-f]{300,}["'`]/],
  ["kryptoplånböcker", /\b(ethereum|metamask|solana|bitcoin)\b.*\b(address|wallet|private)/i],
];

function untar(buf) {
  const files = [];
  let off = 0, longName = null, paxPath = null;
  while (off + 512 <= buf.length) {
    const header = buf.subarray(off, off + 512);
    if (header.every((b) => b === 0)) break;
    const str = (a, b) => header.subarray(a, b).toString("utf8").replace(/\0.*$/s, "");
    const size = parseInt(str(124, 136).trim() || "0", 8);
    const type = String.fromCharCode(header[156] || 48);
    const prefix = str(345, 500);
    const data = buf.subarray(off + 512, off + 512 + size);
    let name = longName ?? paxPath ?? (prefix ? `${prefix}/${str(0, 100)}` : str(0, 100));
    if (type === "L") longName = data.toString("utf8").replace(/\0.*$/s, "");
    else if (type === "x") paxPath = data.toString("utf8").match(/\d+ path=([^\n]*)\n/)?.[1] ?? null;
    else {
      longName = null; paxPath = null;
      if (type === "0" || type === "\0" || type === "7") files.push({ name: name.replace(/^package\//, ""), data });
      else if (type === "1" || type === "2") files.push({ name: name.replace(/^package\//, ""), data: Buffer.alloc(0), link: true });
    }
    off += 512 + Math.ceil(size / 512) * 512;
  }
  return files;
}

async function scanTarball(f) {
  if (!f.tarball?.startsWith(`${REGISTRY}/`)) return [`  VARNING: tarbollen ligger inte i npm-registret: ${clean(f.tarball ?? "saknas", 120)}`];
  const res = await fetch(f.tarball, { signal: AbortSignal.timeout(60_000) });
  if (!res.ok) return [`  Kunde inte hämta tarbollen (${res.status}).`];
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length > MAX_TARBALL) return [`  Tarbollen är ${(buf.length / 1e6).toFixed(0)} MB. För stor för automatisk genomsökning.`];

  const out = [];
  const [algo, expected] = (f.integrity ?? "").split(/-(.*)/s);
  if (algo === "sha512" && expected) {
    const actual = createHash("sha512").update(buf).digest("base64");
    out.push(actual === expected ? "  Checksumma (sha512): stämmer med registret." : "  VARNING: checksumman stämmer INTE med registret.");
  } else out.push("  Checksumma: registret anger ingen sha512.");

  const files = untar(gunzipSync(buf));
  const binaries = files.filter((x) => BINARY_EXT.test(x.name)).map((x) => x.name);
  const links = files.filter((x) => x.link).map((x) => x.name);
  const code = files.filter((x) => CODE_EXT.test(x.name));
  out.push(`  Filer: ${files.length} (${code.length} kodfiler)${binaries.length ? ` · binärer: ${binaries.slice(0, 10).map((b) => clean(b, 80)).join(", ")}` : " · inga binärer"}` +
    (links.length ? ` · VARNING länkar: ${links.slice(0, 5).map((l) => clean(l, 80)).join(", ")}` : ""));

  // Filer som installationsskripten pekar på granskas först och redovisas alltid.
  const scriptText = Object.values(f.installScripts).join(" ");
  const scriptFiles = code.filter((x) => scriptText.includes(x.name.replace(/\.(c?js|mjs)$/, "")));
  for (const s of scriptFiles) {
    const text = s.data.toString("utf8");
    out.push(`  Installationsskriptets fil ${clean(s.name, 80)} (${text.length} tecken), början:`);
    out.push(...text.split("\n").slice(0, 25).map((l) => `    | ${clean(l, 160)}`));
  }

  const hits = [];
  for (const file of code) {
    const text = file.data.toString("utf8");
    const lines = text.split("\n");
    for (const [label, re] of PATTERNS) {
      const idx = lines.findIndex((l) => re.test(l));
      if (idx !== -1) hits.push(`    [${label}] ${clean(file.name, 80)}:${idx + 1}  ${clean(lines[idx].trim(), 140)}`);
    }
    if (lines.some((l) => l.length > 5000)) hits.push(`    [mycket långa rader, minifierad eller förvanskad] ${clean(file.name, 80)}`);
  }
  out.push(hits.length ? `  Mönsterträffar (${hits.length}, max 40 visas, bedöm i sitt sammanhang):` : "  Mönsterträffar: inga.");
  out.push(...hits.slice(0, 40));
  return out;
}

// Skriver till stdout utan console, så att projektens lint-regler (no-console) inte fäller standardens filer.
const print = (text = "") => process.stdout.write(`${text}\n`);

const specs = process.argv.slice(2);
if (!specs.length) {
  print("Användning: node .claude/hooks/package-report.mjs <paket>[@version] ...");
  process.exit(1);
}
const trusted = trustedPackages();
let failed = false;
for (const spec of specs) {
  const p = parseSpec(spec);
  if (p.error) { print(`${spec}: ${p.error}\n`); failed = true; continue; }
  try {
    const f = await packageFacts(p.name, p.want, p.wantType);
    if (f.error) { print(`${spec}: ${f.error}\n`); failed = true; continue; }
    print(summarize(f, { trusted: trusted.has(f.name) }));
    print(`    Paketet skapades för ${f.packageAgeDays ?? "?"} dagar sedan · ${f.maintainers} underhållare · ` +
      `provenance: ${f.provenance ? "ja" : "nej"} · repo: ${f.repository || "saknas"}`);
    if (f.optionalDependencies.length) print(`    Valfria beroenden: ${f.optionalDependencies.slice(0, 12).join(", ")}`);
    if (f.ageDays !== null && f.ageDays < MIN_AGE_DAYS && f.olderStable) {
      print(`    Versionen är yngre än ${MIN_AGE_DAYS} dagar. Senaste äldre stabila version: ${f.name}@${f.olderStable}`);
    }
    for (const line of await scanTarball(f)) print(line);
  } catch (err) {
    print(`${spec}: kunde inte hämtas (${err.message}).`);
    failed = true;
  }
  print();
}
process.exit(failed ? 1 : 0);
