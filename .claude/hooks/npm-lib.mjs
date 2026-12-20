// Gemensamt för npm-vakten (guard-npm.mjs) och paketrapporten (package-report.mjs).
// Hanteras centralt av samma-skrot.
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { projectDir, run } from "./lib.mjs";

export const REGISTRY = "https://registry.npmjs.org";
/** En version måste ha funnits så här länge för att godkännas automatiskt. Kapade paket upptäcks oftast inom timmar eller dagar. */
export const MIN_AGE_DAYS = 7;
const NAME_RE = /^(@[a-z0-9-~][a-z0-9-._~]*\/)?[a-z0-9-~][a-z0-9-._~]*$/;
const EXACT_RE = /^\d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?(\+[0-9A-Za-z.-]+)?$/;
const TAG_RE = /^[a-z][a-z0-9-]*$/i;

// ---------- Kommandotolkning ----------

const INSTALL = new Set(["install", "i", "in", "ins", "inst", "insta", "instal", "isnt", "isnta", "isntal", "isntall", "add", "install-test", "it"]);
const CI = new Set(["ci", "clean-install", "ic", "install-clean", "isntall-clean", "install-ci-test", "cit"]);
const UPDATE = new Set(["update", "up", "upgrade", "udpate"]);
const CREATE = new Set(["create", "init", "innit"]);
const EXEC = new Set(["exec", "x"]);
/** Flaggor som tar ett värde i nästa argument. */
const VALUE_FLAGS = new Set(["--prefix", "-C", "-w", "--workspace", "--registry", "--userconfig", "--cache", "--tag", "--omit", "--include", "--location"]);
/** Flaggor som inte ändrar varifrån paketen hämtas eller hur de installeras. Allt annat kräver en människa. */
const SAFE_FLAGS = new Set([
  "-D", "--save-dev", "-P", "--save-prod", "-O", "--save-optional", "-E", "--save-exact", "-S", "--save",
  "--no-fund", "--no-audit", "--ignore-scripts", "--prefix", "-C", "-w", "--workspace", "--include-workspace-root",
  "--omit", "--include", "--no-save", "--silent", "-s", "--loglevel",
]);

/** npm-kommandon som aldrig laddar ner paket. De kör bara projektets egna skript eller läser information. */
const NO_DOWNLOAD = new Set([
  "run", "run-script", "rum", "urn", "test", "t", "tst", "start", "stop", "restart",
  "ls", "list", "la", "ll", "view", "info", "show", "v", "outdated", "explain", "why", "help", "prefix", "root",
]);

/** Delar en kommandorad i segment (; && || | & radbrytning). "2>&1" och "&>" är omdirigeringar, inte bakgrundskörning. */
function segments(cmd) {
  return cmd
    .replace(/\\\r?\n/g, " ")
    .replace(/(\d?)>&(\d)/g, "$1>FD$2")
    .replace(/&>/g, ">")
    .split(/\r?\n|;|&&|\|\||\||&/)
    .map((s) => s.trim())
    .filter(Boolean);
}

/** Tar bort omdirigeringar (2>&1, >/dev/null, 2>> logg, < fil, PowerShells 2>$null). De ändrar inte vad npm laddar ner. */
function stripRedirections(seg) {
  return seg
    .replace(/(^|\s)[\d*]?>>?\s*\$null(?=\s|$)/gi, "$1")
    .replace(/(^|\s)\d?>>?\s*(FD\d|[^\s"'`$()<>]+)(?=\s|$)/g, "$1").replace(/(^|\s)<\s*[^\s"'`$()<>]+(?=\s|$)/g, "$1").trim();
}

/** Inledande miljövariabler (NAMN=värde npm …). Tillåtna om ingen av dem är en npm-inställning, som npm_config_registry. */
function stripEnvPrefix(tokens) {
  let i = 0;
  while (i < tokens.length && /^[A-Za-z_][A-Za-z0-9_]*=/.test(tokens[i])) {
    if (/^npm_/i.test(tokens[i])) return null;
    i++;
  }
  return tokens.slice(i);
}

/** Underkommandot när segmentet inte går att tolka helt, men början fram till underkommandot är enkel. */
function plainSubcommand(seg) {
  const m = seg.match(/^(?:[A-Za-z_][A-Za-z0-9_]*=[^\s"'`$()<>{}]*\s+)*npm(?:\.cmd)?\s+([a-z-]+)(?=\s|$)/i);
  if (!m || /^npm_/i.test(seg)) return null;
  return m[1].toLowerCase();
}

/** Enkel tokenisering med citattecken. null om segmentet innehåller skalexpansion vi inte kan tolka säkert. */
function tokenize(seg) {
  if (/[$`<>(){}]/.test(seg)) return null;
  const out = [];
  let cur = "", quote = null, has = false;
  for (const ch of seg) {
    if (quote) {
      if (ch === quote) quote = null;
      else cur += ch;
    } else if (ch === "'" || ch === '"') {
      quote = ch; has = true;
    } else if (/\s/.test(ch)) {
      if (cur || has) out.push(cur);
      cur = ""; has = false;
    } else cur += ch;
  }
  if (quote) return null;
  if (cur || has) out.push(cur);
  return out;
}

/**
 * Hittar npm-anrop som kan ladda ner kod.
 * Returnerar en lista med { kind, specs, unsafeFlags, raw } eller { kind: "opaque", raw } när kommandot inte går att tolka säkert.
 */
export function findNpmCalls(command) {
  const calls = [];
  for (const seg of segments(command)) {
    if (!/\bnpm(\.cmd)?\b/.test(seg)) continue;
    const raw = seg.replace(/FD(\d)/g, "&$1");
    const plain = stripRedirections(seg);
    const all = tokenize(plain);
    if (!all) {
      // t.ex. npm test -- -t "$NAMN": underkommandot syns ändå, och run/test laddar aldrig ner något
      if (!NO_DOWNLOAD.has(plainSubcommand(plain))) calls.push({ kind: "opaque", raw });
      continue;
    }
    const tokens = stripEnvPrefix(all);
    if (!tokens) { calls.push({ kind: "opaque", raw }); continue; } // npm_config_registry=… npm i x
    const npmAt = tokens.findIndex((t) => /^npm(\.cmd)?$/i.test(path.basename(t)));
    if (npmAt === -1) continue; // "npm" bara som del av ett ord eller en sökväg
    if (npmAt > 0) {
      // t.ex. "sudo npm i x", "xargs npm i": kan inte bedömas säkert
      calls.push({ kind: "opaque", raw });
      continue;
    }
    let sub = null;
    const positional = [];
    const unsafeFlags = [];
    for (let i = 1; i < tokens.length; i++) {
      const t = tokens[i];
      if (t === "--") { positional.push(...tokens.slice(i + 1)); break; }
      if (t.startsWith("-") && t.length > 1) {
        const flag = t.split("=")[0];
        if (!SAFE_FLAGS.has(flag)) unsafeFlags.push(t);
        if (VALUE_FLAGS.has(flag) && !t.includes("=")) i++;
        continue;
      }
      if (sub === null) sub = t.toLowerCase();
      else positional.push(t);
    }
    if (sub === null) continue;
    if (INSTALL.has(sub)) calls.push({ kind: positional.length ? "add" : "install", specs: positional, unsafeFlags, raw });
    else if (CI.has(sub)) calls.push({ kind: "ci", specs: [], unsafeFlags, raw });
    else if (UPDATE.has(sub)) calls.push({ kind: "update", raw });
    else if (CREATE.has(sub) && positional.length) calls.push({ kind: "create", raw });
    else if (EXEC.has(sub) && !tokens.includes("--no") && !tokens.includes("--no-install")) calls.push({ kind: "exec", raw });
  }
  return calls;
}

/**
 * Tolkar "namn", "namn@1.2.3", "namn@latest", "@scope/namn@1.2.3".
 * Returnerar { name, want, wantType: "exact"|"tag"|"range" } eller { error }.
 */
export function parseSpec(spec) {
  if (/^(\.|\/|~|[a-z]:\\)|:|\.(tgz|tar|tar\.gz)$/i.test(spec)) {
    return { error: `"${spec}" hämtas inte från npm-registret (sökväg, URL, git eller alias).` };
  }
  const at = spec.lastIndexOf("@");
  const [name, want] = at > 0 ? [spec.slice(0, at), spec.slice(at + 1)] : [spec, "latest"];
  if (!NAME_RE.test(name)) return { error: `"${spec}" är inget giltigt paketnamn från npm-registret (GitHub-genvägar som user/repo räknas inte).` };
  if (!want) return { error: `"${spec}" saknar version efter @.` };
  if (EXACT_RE.test(want)) return { name, want, wantType: "exact" };
  if (TAG_RE.test(want)) return { name, want, wantType: "tag" };
  return { name, want, wantType: "range" };
}

// ---------- Registret ----------

async function getJson(url, timeoutMs) {
  const res = await fetch(url, { signal: AbortSignal.timeout(timeoutMs), headers: { accept: "application/json" } });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`${url} svarade ${res.status}`);
  return res.json();
}

const encodeName = (name) => name.replace("/", "%2f");

/** Hämtar fakta om name@want från registret. Kastar vid nätverksfel. Returnerar { error } om paketet eller versionen saknas. */
export async function packageFacts(name, want, wantType) {
  const doc = await getJson(`${REGISTRY}/${encodeName(name)}`, 25_000);
  if (!doc) return { error: `${name} finns inte i npm-registret.` };
  if (wantType === "range") return { error: `${name}@${want} är ett versionsintervall. Ange en exakt version, t.ex. ${name}@${doc["dist-tags"]?.latest ?? "x.y.z"}.` };
  const version = wantType === "tag" ? doc["dist-tags"]?.[want] : want;
  const manifest = version && doc.versions?.[version];
  if (!manifest) return { error: `${name}@${want} finns inte i registret.` };

  const time = doc.time ?? {};
  const published = time[version] ? new Date(time[version]) : null;
  const ageDays = published ? Math.floor((Date.now() - published.getTime()) / 86_400_000) : null;
  const created = time.created ? new Date(time.created) : null;

  // Föregående version (efter publiceringstid) för att se om utgivaren bytts, ett vanligt tecken på kapning.
  const ordered = Object.keys(doc.versions ?? {})
    .filter((v) => time[v])
    .sort((a, b) => new Date(time[a]) - new Date(time[b]));
  const prev = ordered[ordered.indexOf(version) - 1];
  const publisher = manifest["_npmUser"]?.name ?? null;
  const prevPublisher = prev ? (doc.versions[prev]["_npmUser"]?.name ?? null) : null;

  const scripts = manifest.scripts ?? {};
  const installScripts = Object.fromEntries(
    ["preinstall", "install", "postinstall", "prepare"].filter((k) => scripts[k]).map((k) => [k, scripts[k]]),
  );
  if (manifest.gypfile && !installScripts.install) installScripts.install = "node-gyp rebuild (binding.gyp)";

  // Ett nyare, tillräckligt gammalt alternativ när versionen är för ny.
  const olderStable = ordered
    .filter((v) => !v.includes("-") && !doc.versions[v].deprecated && (Date.now() - new Date(time[v])) / 86_400_000 >= MIN_AGE_DAYS)
    .at(-1);

  let weeklyDownloads = null;
  try {
    const dl = await getJson(`https://api.npmjs.org/downloads/point/last-week/${name}`, 8_000);
    weeklyDownloads = typeof dl?.downloads === "number" ? dl.downloads : null;
  } catch {
    /* nedladdningssiffran är bara information */
  }

  return {
    name,
    version,
    description: clean(manifest.description ?? doc.description ?? "", 140),
    license: clean(typeof manifest.license === "string" ? manifest.license : (manifest.license?.type ?? "saknas"), 40),
    repository: clean(typeof manifest.repository === "string" ? manifest.repository : (manifest.repository?.url ?? ""), 120),
    published: published?.toISOString().slice(0, 10) ?? "okänt",
    ageDays,
    packageAgeDays: created ? Math.floor((Date.now() - created.getTime()) / 86_400_000) : null,
    publisher: publisher && clean(publisher, 60),
    publisherChanged: Boolean(publisher && prevPublisher && publisher !== prevPublisher),
    prevVersion: prev ?? null,
    prevPublisher: prevPublisher && clean(prevPublisher, 60),
    maintainers: (doc.maintainers ?? []).length,
    deprecated: manifest.deprecated ? clean(String(manifest.deprecated), 140) : null,
    dependencies: Object.keys(manifest.dependencies ?? {}),
    optionalDependencies: Object.keys(manifest.optionalDependencies ?? {}),
    installScripts,
    provenance: Boolean(manifest.dist?.attestations),
    unpackedSize: manifest.dist?.unpackedSize ?? null,
    tarball: manifest.dist?.tarball ?? null,
    integrity: manifest.dist?.integrity ?? null,
    weeklyDownloads,
    olderStable: olderStable && olderStable !== version ? olderStable : null,
  };
}

// Styrtecken och dolda Unicode-tecken (nollbredd, riktningsbyten). Jämförs som teckenkoder i stället för med ett
// regex, eftersom regler som no-control-regex i projektens lint annars fäller standardens filer.
const HIDDEN_RANGES = [[0x00, 0x1f], [0x7f, 0x9f], [0x200b, 0x200f], [0x202a, 0x202e], [0x2060, 0x206f], [0xfeff, 0xfeff]];
const isHidden = (code) => HIDDEN_RANGES.some(([lo, hi]) => code >= lo && code <= hi);

/** Tar bort styrtecken och dolda Unicode-tecken och kortar ner text som kommer från registret. */
export function clean(text, max = 200) {
  const s = Array.from(String(text), (ch) => (isHidden(ch.codePointAt(0)) ? " " : ch))
    .join("")
    .replace(/BEROENDEGRANSKNING/gi, "beroende-granskning")
    .trim();
  return s.length > max ? `${s.slice(0, max - 1)}…` : s;
}

// ---------- Betrodda paket ----------

/** Standardens lista plus projektets egen (.claude/trusted-packages.local.json, redigeras bara av människan). */
export function trustedPackages() {
  const names = new Set();
  for (const file of ["trusted-packages.json", "trusted-packages.local.json"]) {
    const p = path.join(projectDir, ".claude", file);
    if (!existsSync(p)) continue;
    try {
      const data = JSON.parse(readFileSync(p, "utf8"));
      for (const n of data.packages ?? []) if (typeof n === "string") names.add(n);
    } catch {
      /* trasig lista: inget räknas som betrott därifrån */
    }
  }
  return names;
}

/** Registret som projektet pekar på, om det inte är det officiella. */
export function customRegistry() {
  if (process.env.npm_config_registry || process.env.NPM_CONFIG_REGISTRY) return "miljövariabeln npm_config_registry";
  const npmrc = path.join(projectDir, ".npmrc");
  if (!existsSync(npmrc)) return null;
  const m = readFileSync(npmrc, "utf8").match(/^\s*(@[^:\s]+:)?registry\s*=\s*(\S+)/m);
  return m && !m[2].startsWith(REGISTRY) ? `.npmrc (${clean(m[2], 80)})` : null;
}

// ---------- Sessionsminne ----------
//
// Det användaren har godkänt (eller vakten släppt igenom) ska inte frågas om igen i samma session.
// guard-npm.mjs sparar vad ett kommando installerar. record-npm.mjs (PostToolUse) bekräftar det när
// kommandot faktiskt körts, och sparar ett fingeravtryck av package.json-filerna och lockfilen.
// Filen ligger i systemets temp-mapp och gäller bara den här sessionen.

function statePath(sessionId) {
  if (typeof sessionId !== "string" || !/^[\w-]{1,100}$/.test(sessionId)) return null;
  return path.join(os.tmpdir(), `claude-npm-vakten-${sessionId}.json`);
}

/** { packages: ["namn@version"], fingerprints: [sha256], pending: { tool_use_id: ["namn@version"] } } */
export function readSessionState(sessionId) {
  const empty = { packages: [], fingerprints: [], pending: {} };
  const p = statePath(sessionId);
  if (!p || !existsSync(p)) return empty;
  try {
    const d = JSON.parse(readFileSync(p, "utf8"));
    const strings = (a) => (Array.isArray(a) ? a.filter((x) => typeof x === "string") : []);
    const pending = d.pending && typeof d.pending === "object" ? d.pending : {};
    return {
      packages: strings(d.packages),
      fingerprints: strings(d.fingerprints),
      pending: Object.fromEntries(Object.entries(pending).map(([k, v]) => [k, strings(v)])),
    };
  } catch {
    return empty;
  }
}

export function writeSessionState(sessionId, state) {
  const p = statePath(sessionId);
  if (!p) return;
  try {
    writeFileSync(p, JSON.stringify(state));
  } catch {
    /* utan minne frågar vakten bara igen */
  }
}

/** sha256 av alla package.json-filer och package-lock.json i projektet (committade och nya), eller null. */
export function depsFingerprint() {
  const res = run("git", [
    "ls-files", "--cached", "--others", "--exclude-standard", "--",
    "package.json", "package-lock.json", ":(glob)**/package.json", ":(exclude,glob)**/node_modules/**",
  ]);
  if (!res.ok) return null;
  const files = [...new Set(res.output.split(/\r?\n/).map((l) => l.trim()).filter(Boolean))].sort();
  const hash = createHash("sha256");
  for (const f of files) {
    const p = path.join(projectDir, f);
    const content = existsSync(p) ? readFileSync(p) : Buffer.from("(saknas)");
    hash.update(`${f}|${content.length}|`);
    hash.update(content);
  }
  return hash.digest("hex");
}

// ---------- Säkerhetsagentens utlåtanden ----------

const VERDICT_RE = /^[ \t>*_`-]*BEROENDEGRANSKNING:\s*(GODK(?:Ä|A)ND|AVVISAD)\s+(\S+?)[`*_]*(?:\s+[-–—]\s*(.*))?$/gim;

/** Kvittot när en subagent startas i bakgrunden: "Async agent launched successfully … agentId: a618…". */
const ASYNC_RE = /^Async agent launched\b[\s\S]*?\bagentId:\s*([A-Za-z0-9]{1,64})\b/;

const blockText = (content) => typeof content === "string"
  ? content
  : (Array.isArray(content) ? content.filter((c) => c?.type === "text" && typeof c.text === "string").map((c) => c.text).join("\n") : "");

function readJsonLines(file) {
  const out = [];
  for (const line of readFileSync(file, "utf8").split("\n")) {
    if (!line.trim()) continue;
    try { out.push(JSON.parse(line)); } catch { /* trasig rad: hoppas över */ }
  }
  return out;
}

/**
 * Slutrapporten från en subagent som körts i bakgrunden, eller "" om den inte går att knyta säkert till anropet.
 * Rapporten läses ur subagentens eget transkript (<session>/subagents/agent-<id>.jsonl): det sista
 * assistant-meddelandet, antingen ett SubagentHandback-anrop eller vanlig text. Verktygsresultat och
 * citerad text tidigare i transkriptet räknas aldrig. meta.json måste ange agenttypen security och,
 * om fältet finns, samma tool_use_id som anropet i huvudtranskriptet.
 */
function asyncReport(transcriptPath, agentId, toolUseId) {
  const dir = path.join(path.dirname(transcriptPath), path.basename(transcriptPath, ".jsonl"), "subagents");
  const file = path.join(dir, `agent-${agentId}.jsonl`);
  const metaFile = path.join(dir, `agent-${agentId}.meta.json`);
  if (!existsSync(file) || !existsSync(metaFile)) return "";
  try {
    const meta = JSON.parse(readFileSync(metaFile, "utf8"));
    if (meta?.agentType !== "security") return "";
    if (meta.toolUseId !== undefined && meta.toolUseId !== toolUseId) return "";
  } catch {
    return "";
  }
  const last = readJsonLines(file).filter((e) => e?.type === "assistant" && e.isSidechain && (e.agentId ?? agentId) === agentId).at(-1);
  const content = last?.message?.content;
  if (!Array.isArray(content)) return "";
  const handback = content.find((b) => b?.type === "tool_use" && b.name === "SubagentHandback" && typeof b.input?.message === "string");
  return handback ? handback.input.message : blockText(content);
}

/**
 * Läser sessionens transkript och returnerar Map("namn@version" → { verdict, reason }) från security-agentens svar.
 * Bara svar på Agent-anrop med subagent_type "security" räknas, aldrig text som Claude själv skrivit:
 * tool_result när agenten körs i förgrunden, agentens eget transkript när den körs i bakgrunden.
 * Den hand-back som bakgrundsagenten skickar in i huvudtranskriptet (queued_command) läses inte, den har ingen säker koppling till anropet.
 */
export function securityVerdicts(transcriptPath) {
  const verdicts = new Map();
  if (typeof transcriptPath !== "string" || !existsSync(transcriptPath)) return verdicts;
  const securityCalls = new Set();
  const lines = readFileSync(transcriptPath, "utf8").split("\n");
  for (const line of lines) {
    if (!line.includes("tool_")) continue;
    let entry;
    try { entry = JSON.parse(line); } catch { continue; }
    if (entry.isSidechain) continue;
    const content = entry.message?.content;
    if (!Array.isArray(content)) continue;
    for (const block of content) {
      if (block?.type === "tool_use" && (block.name === "Agent" || block.name === "Task") && block.input?.subagent_type === "security") {
        securityCalls.add(block.id);
      } else if (block?.type === "tool_result" && securityCalls.has(block.tool_use_id)) {
        let text = blockText(block.content);
        const async = text.match(ASYNC_RE);
        if (async) text = asyncReport(transcriptPath, async[1], block.tool_use_id);
        for (const m of text.matchAll(VERDICT_RE)) {
          verdicts.set(m[2], { verdict: m[1].toUpperCase().startsWith("GODK") ? "GODKÄND" : "AVVISAD", reason: clean(m[3] ?? "", 200) });
        }
      }
    }
  }
  return verdicts;
}

// ---------- Sammanfattning ----------

const fmtNum = (n) => (n >= 1e6 ? `${(n / 1e6).toFixed(1)} milj.` : n >= 1e3 ? `${Math.round(n / 1e3)} tusen` : String(n));

export function summarize(f, extra = {}) {
  const scripts = Object.entries(f.installScripts);
  const deps = f.dependencies;
  const lines = [
    `• ${f.name}@${f.version}${f.description ? ` – ${f.description}` : ""}`,
    `    Licens ${f.license} · publicerad ${f.published}${f.ageDays !== null ? ` (${f.ageDays} dagar sedan)` : ""}` +
      `${f.publisher ? ` av ${f.publisher}` : ""} · ${f.weeklyDownloads !== null ? `${fmtNum(f.weeklyDownloads)} nedladdningar/vecka` : "nedladdningar okänt"}`,
    `    Beroenden: ${deps.length ? `${deps.length} (${deps.slice(0, 8).join(", ")}${deps.length > 8 ? ", …" : ""})` : "inga"}` +
      ` · installationsskript: ${scripts.length ? scripts.map(([k, v]) => `${k}: ${clean(v, 60)}`).join("; ") : "inga"}`,
  ];
  if (f.deprecated) lines.push(`    VARNING: versionen är markerad som föråldrad: ${f.deprecated}`);
  if (f.publisherChanged) lines.push(`    VARNING: publicerad av ${f.publisher}, men förra versionen (${f.prevVersion}) av ${f.prevPublisher}.`);
  if (extra.trusted !== undefined) lines.push(`    Betrodda listan: ${extra.trusted ? "ja" : "nej"}${extra.verdict ? ` · säkerhetsagenten: ${extra.verdict}` : ""}`);
  return lines.join("\n");
}
