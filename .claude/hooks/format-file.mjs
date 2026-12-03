// PostToolUse (Write|Edit|MultiEdit): formaterar den ändrade filen med projektets Prettier.
// Gör ingenting om Prettier inte är installerat i projektet. Blockerar aldrig.
// Prettier körs via node utan shell, och sökvägen skickas efter `--` så att den aldrig tolkas som en flagga.
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { projectDir, readInput, relativeToProject, run } from "./lib.mjs";

const FORMATTABLE = new Set([
  ".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs",
  ".json", ".css", ".scss", ".html", ".md", ".yml", ".yaml",
]);

const input = await readInput();
if (!input) process.exit(0);
const rel = relativeToProject(input.tool_input?.file_path);
if (!rel || rel.startsWith("..") || rel.startsWith(".claude/")) process.exit(0);
if (!FORMATTABLE.has(path.extname(rel))) process.exit(0);

// Hitta Prettiers körbara fil via dess package.json (fungerar likadant på alla plattformar).
const pkgFile = path.join(projectDir, "node_modules", "prettier", "package.json");
if (!existsSync(pkgFile)) process.exit(0);
let binRel;
try {
  const pkg = JSON.parse(readFileSync(pkgFile, "utf8"));
  binRel = typeof pkg.bin === "string" ? pkg.bin : pkg.bin?.prettier;
} catch {
  process.exit(0);
}
if (!binRel) process.exit(0);
const bin = path.join(projectDir, "node_modules", "prettier", binRel);

const res = run(process.execPath, [bin, "--write", "--log-level", "warn", "--", rel], { timeout: 30_000 });
if (!res.ok && res.output.trim()) {
  // Syntaxfel o.d. Visas för Claude som information, inte som blockering.
  process.stderr.write(`Prettier kunde inte formatera ${rel}:\n${res.output.slice(0, 2000)}\n`);
}
process.exit(0);
