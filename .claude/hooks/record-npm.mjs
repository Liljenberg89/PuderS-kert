// PostToolUse (Bash|PowerShell): npm-vaktens minne för sessionen.
// Körs bara när kommandot faktiskt fått köras, alltså efter ditt eller vaktens godkännande.
//   – paket som guard-npm.mjs noterat för just det här anropet räknas som godkända resten av sessionen
//   – efter npm install/ci sparas ett fingeravtryck av package.json-filerna och lockfilen, så att
//     samma beroenden inte frågas om igen (t.ex. npm ci efter en godkänd installation)
// Säger aldrig nej och skriver inget till Claude. Ett fel här betyder bara att vakten frågar igen.
import { readInput } from "./lib.mjs";
import { depsFingerprint, findNpmCalls, readSessionState, writeSessionState } from "./npm-lib.mjs";

try {
  const input = await readInput();
  const command = input?.tool_input?.command;
  if (typeof command !== "string") process.exit(0);
  const calls = findNpmCalls(command);
  const installs = calls.some((c) => c.kind === "add" || c.kind === "install" || c.kind === "ci");
  if (!installs) process.exit(0);

  const state = readSessionState(input.session_id);
  const id = input.tool_use_id;
  if (typeof id === "string" && state.pending[id]) {
    state.packages = [...new Set([...state.packages, ...state.pending[id]])];
    delete state.pending[id];
  }
  const fp = depsFingerprint();
  if (fp && !state.fingerprints.includes(fp)) state.fingerprints = [...state.fingerprints, fp].slice(-50);
  writeSessionState(input.session_id, state);
} catch {
  /* minnet är en bekvämlighet, inget skydd */
}
process.exit(0);
