// PreToolUse (Read|Write|Edit|MultiEdit|NotebookEdit): skyddar filer som agenten inte ska läsa eller ändra.
// Stänger vid tvekan: trasig input eller en sökväg som inte är en sträng blockeras.
import path from "node:path";
import { block, isSecretEnvFile, readInput, relativeToProject } from "./lib.mjs";

const input = await readInput();
if (input === null) block("hook-input gick inte att tolka. Försök igen.");

const tool = input.tool_name ?? "";
const raw = input.tool_input?.file_path ?? input.tool_input?.notebook_path;
if (raw === undefined) process.exit(0);
if (typeof raw !== "string") block("ogiltig sökväg i verktygsanropet.");

const rel = relativeToProject(raw);
if (!rel) process.exit(0);
const base = path.posix.basename(rel);
const lower = rel.toLowerCase();
const isWrite = tool !== "Read";
const allowStandardEdits = process.env.CLAUDE_STANDARD_EDIT === "1";

// Hemligheter skyddas även utanför projektmappen, och även mot läsning.
if (isSecretEnvFile(base)) {
  block(`${rel} innehåller hemligheter. Agenten får varken läsa eller ändra den. Använd .env.example och be människan om värden.`);
}

if (!isWrite || rel.startsWith("..")) process.exit(0); // utanför projektet: normal behörighetskontroll

if (base.toLowerCase() === "package-lock.json") {
  block("package-lock.json redigeras inte för hand. Kör npm install/npm uninstall (kräver godkännande).");
}
if (lower === ".claude/trusted-packages.local.json") {
  block("listan över betrodda paket redigeras bara av människan. Föreslå ändringen i stället.");
}
if (lower === ".git" || lower.startsWith(".git/")) {
  block("filer i .git/ får inte ändras direkt. Använd git-kommandon.");
}
if (
  !allowStandardEdits &&
  (lower.startsWith(".claude/rules/standard/") ||
    lower.startsWith(".claude/hooks/") ||
    lower === ".claude/settings.json" ||
    lower === ".claude/trusted-packages.json" ||
    lower === ".claude/.standard-manifest" ||
    // Körs utan fråga (allow-listan), så agenten får inte ändra det.
    lower === ".claude/skills/check-ui/check-ui.mjs" ||
    // auto-pilot.sh --borta kör de här och pushar på deras utlåtande, så agenten får inte ändra dem.
    lower === "scripts/auto-pilot.sh" ||
    lower === "scripts/natt-skift.sh" ||
    lower === "scripts/samma-skrot.sh" ||
    lower === "scripts/check-push.mjs" ||
    lower === "scripts/usage-probe.mjs" ||
    lower === "plan/prompt.md")
) {
  block(
    `${rel} hanteras centralt i samma-skrot och skrivs över vid uppdatering. ` +
      "Lägg projektspecifika regler i CLAUDE.md eller .claude/rules/<eget-namn>.md, behörigheter i " +
      ".claude/settings.local.json, eller ändra i samma-skrot-repot och kör install.sh --update.",
  );
}
process.exit(0);
