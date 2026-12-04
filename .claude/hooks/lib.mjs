// Gemensamma hjälpfunktioner för hooks. Hanteras centralt av claude-standard.
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

export const projectDir = process.env.CLAUDE_PROJECT_DIR || process.cwd();
export const isWindows = process.platform === "win32";

/**
 * Läser hook-input (JSON på stdin).
 * Returnerar {} om stdin är tomt och null om JSON:en inte går att tolka,
 * så att skyddande hooks kan välja att stänga (blockera) vid trasig input.
 */
export async function readInput() {
  const chunks = [];
  for await (const chunk of process.stdin) chunks.push(chunk);
  const raw = Buffer.concat(chunks).toString("utf8").trim();
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch {
    return null;
  }
}

/** Blockerar verktygsanropet: stderr visas för Claude, exit 2 stoppar anropet. */
export function block(reason) {
  process.stderr.write(`Blockerad: ${reason}\n`);
  process.exit(2);
}

/**
 * Kör ett kommando i projektmappen utan shell.
 * Använd bara med fasta argument. Använd `runNpm` för npm-skript.
 */
export function run(cmd, args, opts = {}) {
  const res = spawnSync(cmd, args, {
    cwd: projectDir,
    encoding: "utf8",
    shell: false,
    timeout: opts.timeout ?? 5 * 60 * 1000,
    env: process.env,
  });
  return {
    ok: res.status === 0,
    status: res.status,
    output: `${res.stdout ?? ""}${res.stderr ?? ""}`,
  };
}

/**
 * Kör `npm run -s <script>`. På Windows är npm en .cmd-fil som kräver shell,
 * men skriptnamnet kommer bara från vår egen fasta lista, aldrig från hook-input.
 */
export function runNpm(script, opts = {}) {
  if (!/^[a-z0-9:_-]+$/i.test(script)) throw new Error(`Ogiltigt skriptnamn: ${script}`);
  const res = spawnSync("npm", ["run", "-s", script], {
    cwd: projectDir,
    encoding: "utf8",
    shell: isWindows,
    timeout: opts.timeout ?? 5 * 60 * 1000,
    env: process.env,
  });
  return {
    ok: res.status === 0,
    status: res.status,
    output: `${res.stdout ?? ""}${res.stderr ?? ""}`,
  };
}

/** Projektets npm-skript, eller {} om package.json saknas. */
export function npmScripts() {
  const file = path.join(projectDir, "package.json");
  if (!existsSync(file)) return {};
  try {
    return JSON.parse(readFileSync(file, "utf8")).scripts ?? {};
  } catch {
    return {};
  }
}

/** Sökväg relativ till projektet, med / som separator. */
export function relativeToProject(filePath) {
  if (typeof filePath !== "string" || !filePath) return "";
  const abs = path.isAbsolute(filePath) ? filePath : path.join(projectDir, filePath);
  return path.relative(projectDir, abs).split(path.sep).join("/");
}

/** Sant för .env-filer med hemligheter, men inte för .env.example. Skiftlägesokänsligt (Windows/macOS). */
export function isSecretEnvFile(fileName) {
  const base = fileName.toLowerCase();
  return /^\.env(\..+)?$/.test(base) && base !== ".env.example";
}

/** Sista n raderna av en text. */
export function tail(text, n = 60) {
  const lines = text.trimEnd().split("\n");
  return lines.length > n ? ["…", ...lines.slice(-n)].join("\n") : lines.join("\n");
}
