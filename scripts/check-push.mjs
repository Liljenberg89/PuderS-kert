#!/usr/bin/env node
// Kontroll före push i auto-pilot.sh --borta. Agenten pushar aldrig själv: skriptet gör det, efter den här kontrollen
// och efter `npm run check`. Hanteras centralt av samma-skrot. Ändringar görs där.
//
//   node scripts/check-push.mjs     exit 0 = OK att pusha · exit 1 = stoppa (skälet skrivs till stderr)
//
// Kontrollerar det som ännu inte finns på origin (ny branch: allt sedan huvudbranchen):
//   – branchen är inte huvudbranchen (main/master/develop eller origin/HEAD)
//   – inga filer som brukar innehålla hemligheter (.env, nycklar, certifikat)
//   – inga tillagda rader som ser ut som nycklar, tokens eller lösenord
//   – inga ändringar i standardens skyddsräcken, CI-flöden, .husky eller .npmrc (pushas av dig)
//   – npm-skripten i rotens package.json är oförändrade (check, test … är det kontrollen bygger på)
//   – storleken: högst AUTOPILOT_MAX_PUSH_LINES rader (1500) och AUTOPILOT_MAX_PUSH_FILES filer (60) per push
import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";

export const SECRET_PATTERNS = [
  [/AKIA[0-9A-Z]{16}/, "AWS-nyckel"],
  [/gh[pousr]_[A-Za-z0-9]{30,}/, "GitHub-token"],
  [/github_pat_[A-Za-z0-9_]{30,}/, "GitHub-token"],
  [/sk-(?:ant-|proj-)?[A-Za-z0-9_-]{20,}/, "API-nyckel (sk-)"],
  [/[sr]k_live_[A-Za-z0-9]{16,}/, "Stripe-nyckel"],
  [/xox[baprs]-[A-Za-z0-9-]{10,}/, "Slack-token"],
  [/-----BEGIN [A-Z ]*PRIVATE KEY-----/, "privat nyckel"],
  [/mongodb(?:\+srv)?:\/\/[^\s:@/]+:[^\s@/]+@/, "MongoDB-adress med lösenord"],
  [/AIza[0-9A-Za-z_-]{35}/, "Google API-nyckel"],
  [/(?:password|passwd|secret|api[_-]?key|token)\s*[:=]\s*["'][^"'\s]{12,}["']/i, "hårdkodat lösenord eller nyckel"],
];
export const SECRET_FILE_RE = /(?:^|\/)(?:\.env(?:\.[\w-]+)?|id_rsa|id_ed25519|[^/]*\.pem|[^/]*\.p12|[^/]*\.pfx|[^/]*\.key|credentials\.json)$/i;
const SAFE_FILE_RE = /\.(?:example|sample|template)$/i;
export const PROTECTED_BRANCHES = ["main", "master", "develop", "production", "release"];
// Ändringar här pushas aldrig automatiskt: standardens skyddsräcken, och CI-flöden (som kör med repots hemligheter).
export const GUARDED_PATH_RE = /^(?:\.claude\/(?:hooks\/|rules\/standard\/|settings\.json$|trusted-packages|skills\/check-ui\/check-ui\.mjs$)|scripts\/(?:auto-pilot\.sh|natt-skift\.sh|samma-skrot\.sh|check-push\.mjs|usage-probe\.mjs)$|plan\/prompt\.md$|\.github\/workflows\/|\.husky\/|\.npmrc$)/i;

/**
 * Ren kontroll av en diff. Returnerar en lista med skäl att stoppa (tom lista = OK).
 * numstat: utdata från `git diff --numstat`, diff: `git diff --unified=0`, names: tillagda/ändrade filer,
 * allNames: alla berörda filer, även borttagna (standard: names), changedScripts: ändrade npm-skript i rotens package.json.
 */
export function checkDiff({ branch, defaultBranch, numstat, diff, names, allNames, changedScripts = [] }, limits = {}) {
  const maxLines = limits.maxLines ?? 1500;
  const maxFiles = limits.maxFiles ?? 60;
  const problems = [];
  if (!branch || branch === "HEAD") problems.push("Ingen branch är utcheckad (detached HEAD).");
  else if (PROTECTED_BRANCHES.includes(branch) || branch === defaultBranch)
    problems.push(`Branchen "${branch}" är en huvudbranch. Borta-läget pushar bara feature-brancher.`);

  const rows = String(numstat).split("\n").filter(Boolean);
  const lines = rows.reduce((sum, r) => {
    const [a, d] = r.split("\t");
    return sum + (Number.parseInt(a, 10) || 0) + (Number.parseInt(d, 10) || 0);
  }, 0);
  if (rows.length > maxFiles) problems.push(`Pushen rör ${rows.length} filer (gräns ${maxFiles}).`);
  if (lines > maxLines) problems.push(`Pushen är ${lines} ändrade rader (gräns ${maxLines}).`);

  for (const name of allNames ?? names) {
    if (GUARDED_PATH_RE.test(name)) problems.push(`${name} ändrades. Sådana ändringar pushar du själv efter granskning.`);
  }
  if (changedScripts.length)
    problems.push(`npm-skripten ${changedScripts.join(", ")} i package.json ändrades. Kontrollerna bygger på dem, så den ändringen pushar du själv.`);
  for (const name of names) {
    if (SECRET_FILE_RE.test(name) && !SAFE_FILE_RE.test(name)) problems.push(`Filen ${name} brukar innehålla hemligheter.`);
  }
  let file = "";
  for (const line of String(diff).split("\n")) {
    if (line.startsWith("+++ ")) file = line.slice(6);
    if (!line.startsWith("+") || line.startsWith("+++")) continue;
    for (const [re, label] of SECRET_PATTERNS) {
      if (re.test(line)) {
        problems.push(`${file || "en fil"} verkar innehålla en ${label}.`);
        break;
      }
    }
  }
  return [...new Set(problems)];
}

/** Namnen på de skript i rotens package.json som skiljer sig mellan två versioner av filen. */
export function diffScripts(beforeText, afterText) {
  const scripts = (text) => {
    try {
      return JSON.parse(text)?.scripts ?? {};
    } catch {
      return {};
    }
  };
  const a = scripts(beforeText), b = scripts(afterText);
  return [...new Set([...Object.keys(a), ...Object.keys(b)])].filter((k) => a[k] !== b[k]).sort();
}

const git = (...args) => execFileSync("git", args, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], maxBuffer: 64 * 1024 * 1024 }).trim();
const tryGit = (...args) => {
  try {
    return git(...args);
  } catch {
    return null;
  }
};

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const branch = git("rev-parse", "--abbrev-ref", "HEAD");
    const originHead = tryGit("symbolic-ref", "--short", "refs/remotes/origin/HEAD"); // t.ex. origin/main
    const defaultBranch = originHead?.replace(/^origin\//, "") ?? null;
    const base =
      (tryGit("rev-parse", "--verify", "--quiet", `refs/remotes/origin/${branch}`) && `origin/${branch}`) ||
      originHead ||
      ["origin/main", "origin/master"].find((b) => tryGit("rev-parse", "--verify", "--quiet", b));
    if (!base) throw new Error("Hittar varken branchen eller huvudbranchen på origin. Kör git fetch.");
    const range = base === `origin/${branch}` ? `${base}..HEAD` : `${base}...HEAD`;
    const mergeBase = base === `origin/${branch}` ? base : git("merge-base", base, "HEAD");
    const problems = checkDiff(
      {
        branch,
        defaultBranch,
        numstat: git("diff", "--numstat", range),
        diff: git("diff", "--unified=0", "--no-color", range),
        names: git("diff", "--name-only", "--diff-filter=AMR", range).split("\n").filter(Boolean),
        allNames: git("diff", "--name-only", range).split("\n").filter(Boolean),
        changedScripts: diffScripts(tryGit("show", `${mergeBase}:package.json`) ?? "", tryGit("show", "HEAD:package.json") ?? ""),
      },
      { maxLines: Number(process.env.AUTOPILOT_MAX_PUSH_LINES) || undefined, maxFiles: Number(process.env.AUTOPILOT_MAX_PUSH_FILES) || undefined },
    );
    if (problems.length) {
      process.stderr.write(`Push stoppad:\n${problems.map((p) => `  – ${p}`).join("\n")}\n`);
      process.exit(1);
    }
    process.stdout.write(`Push-kontroll OK (${range}).\n`);
  } catch (err) {
    // Stänger vid tvekan: kan kontrollen inte köras blir det ingen push.
    process.stderr.write(`Push stoppad: kontrollen kunde inte köras (${err.message.split("\n")[0]}).\n`);
    process.exit(1);
  }
}
