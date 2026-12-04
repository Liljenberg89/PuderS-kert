// SessionStart: ger Claude en kort lägesbild (branch, uppgifter, blockeringar).
// Stdout från en SessionStart-hook läggs till i Claudes kontext.
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { projectDir, run } from "./lib.mjs";

const lines = [];

const branch = run("git", ["rev-parse", "--abbrev-ref", "HEAD"], { timeout: 5000 });
if (branch.ok) {
  const name = branch.output.trim();
  lines.push(`Git-branch: ${name}${["main", "master"].includes(name) ? " (OBS: skapa en feature-branch innan du ändrar kod)" : ""}`);
}

const tasksFile = path.join(projectDir, "plan", "tasks.md");
if (existsSync(tasksFile)) {
  // Kryssrutor i HTML-kommentarer (t.ex. formatexempel) är inte uppgifter.
  const text = readFileSync(tasksFile, "utf8").replace(/<!--[\s\S]*?-->/g, "");
  const open = (text.match(/^\s*- \[ \]/gm) ?? []).length;
  const done = (text.match(/^\s*- \[x\]/gim) ?? []).length;
  if (open + done > 0) lines.push(`plan/tasks.md: ${done} klara, ${open} kvar.`);
}

const progressFile = path.join(projectDir, "plan", "progress.md");
if (existsSync(progressFile) && /^## BLOCKERAD/m.test(readFileSync(progressFile, "utf8"))) {
  lines.push("plan/progress.md innehåller en BLOCKERAD-notering. Läs den innan du fortsätter.");
}

const versionFile = path.join(projectDir, ".claude", ".standard-version");
if (existsSync(versionFile)) lines.push(`claude-standard: ${readFileSync(versionFile, "utf8").trim()}`);

if (lines.length) process.stdout.write(`Projektläge:\n- ${lines.join("\n- ")}\n`);
process.exit(0);
