// PreToolUse (Bash|PowerShell): stoppar kommandon som går runt behörighetsreglerna.
// Behörighetsregler matchar på kommandots början. Det här fångar farliga flaggor och sökvägar var som helst i kommandot.
// Det är ett skyddsräcke och ingen säkerhetsgräns. Kör loopen utan tillsyn bara på en maskin utan riktiga hemligheter.
import { block, readInput } from "./lib.mjs";

const input = await readInput();
if (input === null) block("hook-input gick inte att tolka. Försök igen.");
const command = input.tool_input?.command;
if (command === undefined) process.exit(0);
if (typeof command !== "string") block("ogiltigt kommando i verktygsanropet.");

const cmd = command.replace(/\\\r?\n/g, " "); // radfortsättningar
const RULES = [
  {
    // .env, .env.local, server/.env, "--env-file=.env" … men inte .env.example
    test: /(^|[\s"'=:/(<`])\.env(\.(?!example\b)[\w.-]+)?(?=$|[\s"';|&)<>`])/i,
    reason: "kommandot rör en .env-fil med hemligheter. Be människan köra det själv.",
  },
  {
    test: /\bgit\b[^;&|\n]*\s--no-index\b/,
    reason: "`git diff --no-index` kan läsa godtyckliga filer utanför git.",
  },
  {
    test: /\bgit\b[^;&|\n]*\s--(output|ext-diff)\b/,
    reason: "`--output`/`--ext-diff` kan skriva filer eller köra program via git.",
  },
  {
    test: /\bgit\s+commit\b[^;&|\n]*\s(--amend|--no-verify|-n\b)/,
    reason: "commits får inte skriva om historik (--amend) eller hoppa över kontroller (--no-verify).",
  },
  {
    test: /\bgit\s+(push|branch|checkout|switch)\b[^;&|\n]*\s(-f\b|--force\b|--force-with-lease\b|--discard-changes\b|-D\b|-M\b)/,
    reason: "tvingande git-operationer (force, radera eller flytta grenar) görs av människan.",
  },
  {
    test: /\bgit\s+(reset\s+--hard|clean\b|filter-branch|update-ref|reflog\s+expire)/,
    reason: "destruktiva git-operationer görs av människan.",
  },
  {
    test: /\bnpm\s+audit\s+fix\b|\bnpm\s+(i|install|ci|update|up|uninstall|rm|add)\b[^;&|\n]*--force\b/,
    reason: "automatiska beroendeuppgraderingar ändrar package.json och package-lock. Föreslå ändringen i stället.",
  },
  {
    test: /\bnpx\s+(?!--no\b|--no-install\b)(-y\b|--yes\b|\S)/,
    reason: "`npx` utan `--no` kan ladda ner och köra paket från nätet. Använd `npx --no <verktyg>` eller ett npm-skript.",
  },
  {
    // Listan över betrodda paket och npm-vakten styr vad som installeras utan fråga.
    test: /trusted-packages|claude-npm-vakten|hooks[\\/](guard-npm|npm-lib|record-npm)\.mjs/i,
    reason: "npm-vaktens filer och listan över betrodda paket ändras bara av människan.",
  },
  {
    test: /\b(curl|wget)\b[^;&|\n]*\s(-d\b|--data|-F\b|--form|-T\b|--upload-file|-X\s*(POST|PUT|PATCH))/i,
    reason: "kommandot skickar data till en extern adress.",
  },
];

for (const { test, reason } of RULES) {
  if (test.test(cmd)) block(reason);
}
process.exit(0);
