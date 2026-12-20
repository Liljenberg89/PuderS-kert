// PreToolUse (Agent|Task): i auto-piloten (CLAUDE_AUTOPILOT=1) får bara security-agenten startas,
// för beroendegranskning. Andra underagenter skulle ärva loopens frihet utan tillsyn.
import { block, readInput } from "./lib.mjs";

if (process.env.CLAUDE_AUTOPILOT !== "1") process.exit(0);
const input = await readInput();
if (input === null) block("hook-input gick inte att tolka. Försök igen.");
const type = input.tool_input?.subagent_type;
if (type !== "security") {
  block(`i loopen får bara security-agenten startas (för beroendegranskning), inte "${type ?? "okänd"}".`);
}
process.exit(0);
