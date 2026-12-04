// Stop: när Claude är klar med ett svar och har ändrat kod, kör typecheck och lint.
// Fallerar de skickas felen tillbaka till Claude (exit 2) så att den fixar dem innan den stannar.
//
// - Körs bara om det finns ocommittade ändringar i kodfiler.
// - Körs inte om Claude redan fortsätter på grund av en stop-hook (stop_hook_active).
// - Tester körs inte här (för långsamt per svar). De körs i /implement-task och i CI.
// - Stäng av tillfälligt med CLAUDE_SKIP_QUALITY_GATE=1.
import { npmScripts, readInput, run, runNpm, tail } from "./lib.mjs";

const input = await readInput();
if (!input || input.stop_hook_active || process.env.CLAUDE_SKIP_QUALITY_GATE === "1") process.exit(0);

const scripts = npmScripts();
const checks = ["typecheck", "lint"].filter((name) => scripts[name]);
if (checks.length === 0) process.exit(0);

// --untracked-files=all: annars visas en ny mapp som "src/" och inte filerna i den.
const status = run("git", ["status", "--porcelain", "--untracked-files=all"], { timeout: 15_000 });
if (!status.ok) process.exit(0); // inte ett git-repo
const CODE = /\.(ts|tsx|js|jsx|mjs|cjs)$/;
const changedCode = status.output
  .split("\n")
  .map((line) => line.slice(3).trim().replace(/^"|"$/g, ""))
  .some((file) => CODE.test(file));
if (!changedCode) process.exit(0);

for (const name of checks) {
  const res = runNpm(name);
  if (!res.ok) {
    process.stderr.write(
      `Kvalitetsgrind: \`npm run ${name}\` fallerar efter dina ändringar. ` +
        `Åtgärda felen innan du avslutar (stäng inte av regler och lägg inte till any):\n\n` +
        `${tail(res.output, 60)}\n`,
    );
    process.exit(2);
  }
}
process.exit(0);
