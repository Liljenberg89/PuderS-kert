// PreToolUse (Bash|PowerShell): grindvakt för allt som laddar ner npm-paket.
//
//   1. Varje nytt paket måste först ha granskats av security-agenten i samma session
//      (raden "BEROENDEGRANSKNING: GODKÄND namn@version" i agentens svar). Annars nekas kommandot.
//   2. Godkänt + på betrodda listan + minst MIN_AGE_DAYS dagar gammalt + inga installationsskript
//      + samma utgivare som förra versionen + officiella registret → körs utan att fråga.
//      I borta-läget (CLAUDE_AUTOPILOT_AWAY=1, satt av auto-pilot.sh --borta) krävs inte betrodda listan, men allt annat.
//   3. Allt annat frågar människan, med en sammanfattning av vad som laddas ner.
//   4. Det som redan körts i sessionen (godkänt av människan eller av vakten) frågas inte om igen:
//      samma namn@version, eller samma package.json-filer och lockfil (se sessionsminnet i npm-lib.mjs).
//
// Stänger vid tvekan: ett fel i vakten blir en fråga till människan, aldrig ett tyst godkännande.
import { readInput, run } from "./lib.mjs";
import {
  MIN_AGE_DAYS, customRegistry, depsFingerprint, findNpmCalls, packageFacts, parseSpec, readSessionState,
  securityVerdicts, summarize, trustedPackages, writeSessionState,
} from "./npm-lib.mjs";

const AWAY_MIN_WEEKLY_DOWNLOADS = 10_000;
const AWAY_MIN_PACKAGE_AGE_DAYS = 90;

let trusted = new Set();
let session = { packages: [], fingerprints: [], pending: {} };
/** namn@version som det här kommandot installerar. Bekräftas av record-npm.mjs när kommandot körts. */
const pending = [];

function decide(decision, reason, context) {
  const out = { hookSpecificOutput: { hookEventName: "PreToolUse", permissionDecision: decision, permissionDecisionReason: reason } };
  if (context) out.hookSpecificOutput.additionalContext = context;
  process.stdout.write(JSON.stringify(out));
  process.exit(0);
}

const REVIEW_HOWTO = (specs) =>
  `Kör security-agenten först (Agent med subagent_type "security") och be den göra en beroendegranskning av: ${specs.join(" ")}.\n` +
  "Agenten ser inte den här konversationen. Skriv därför i uppdraget, med en rad var:\n" +
  "  SYFTE: vad paketet ska lösa, och vilken uppgift i plan/tasks.md det hör till\n" +
  "  ANVÄNDS I: workspace och filer där det ska användas, och om det är ett utvecklingsberoende (-D)\n" +
  "  ALTERNATIV: vad du övervägt i stället (inbyggt i Node eller webbläsaren, paket som redan finns, skriva det själv) och varför det inte räcker\n" +
  `Agenten kör \`node .claude/hooks/package-report.mjs ${specs.join(" ")}\` och svarar med en rad per paket: ` +
  "`BEROENDEGRANSKNING: GODKÄND namn@version` eller `BEROENDEGRANSKNING: AVVISAD namn@version – skäl`.\n" +
  `Installera sedan med exakt version: \`npm install ${specs.join(" ")}\` (plus -D eller -w som tidigare). ` +
  "Skriv inte själv in utlåtandet: vakten läser bara agentens eget svar.";

let fingerprint;
/** Samma package.json-filer och lockfil som efter ett kommando som redan körts i sessionen. */
function sameDepsAsBefore() {
  fingerprint ??= depsFingerprint();
  return Boolean(fingerprint && session.fingerprints.includes(fingerprint));
}

async function main() {
  const input = await readInput();
  if (input === null) decide("ask", "npm-vakten kunde inte tolka hook-input. Godkänn bara om du vet vad kommandot laddar ner.");
  trusted = trustedPackages();
  session = readSessionState(input.session_id);
  const command = input.tool_input?.command;
  if (typeof command !== "string") process.exit(0);

  const calls = findNpmCalls(command);
  if (calls.length === 0) process.exit(0);

  const asks = [];
  const denies = [];
  const autoNotes = [];

  for (const call of calls) {
    switch (call.kind) {
      case "opaque":
        asks.push(`Kommandot "${call.raw}" anropar npm på ett sätt som vakten inte kan tolka säkert (variabler, miljöinställningar, sudo, xargs eller liknande). Kontrollera vad det laddar ner.`);
        break;
      case "exec":
        denies.push(`"${call.raw}" laddar ner och kör paket från nätet. Använd ett npm-skript eller \`npm exec --no -- <verktyg>\`.`);
        break;
      case "create":
        asks.push(`"${call.raw}" laddar ner och kör ett startpaket (create-*/init) från npm. Det granskas inte automatiskt.`);
        break;
      case "update":
        denies.push("`npm update` kan ladda ner nya versioner av alla beroenden på en gång, och de kan inte granskas i förväg. " +
          "Uppdatera ett paket i taget med `npm install <paket>@<exakt version>` (efter beroendegranskning), eller låt Dependabot göra det.");
        break;
      case "ci":
      case "install": {
        const status = run("git", ["status", "--porcelain"]);
        const changed = status.ok
          ? status.output.split("\n").filter((l) => /(^|[\s/"])(package\.json|package-lock\.json)"?\s*$/.test(l.trim()))
          : ["(git status misslyckades)"];
        if (call.unsafeFlags.length) {
          asks.push(`"${call.raw}" har flaggor som vakten inte känner igen som ofarliga: ${call.unsafeFlags.join(" ")}.`);
        } else if (call.kind === "ci" && changed.length === 0) {
          autoNotes.push("npm ci installerar exakt det som står i den committade package-lock.json. Inget nytt läggs till.");
        } else if (changed.length && status.ok && sameDepsAsBefore()) {
          autoNotes.push(`"${call.raw}": package.json och package-lock.json är oförändrade sedan ett npm-kommando som redan godkänts i den här sessionen.`);
        } else if (call.kind === "install" && changed.length === 0) {
          denies.push("Använd `npm ci` för att installera det som redan står i package-lock.json. Det godkänns automatiskt. " +
            "Ett nytt paket installeras med `npm install <paket>@<version>` efter beroendegranskning.");
        } else {
          asks.push(`"${call.raw}" installerar från package.json/package-lock.json som har ocommittade ändringar:\n` +
            `${changed.map((l) => `    ${l.trim()}`).join("\n")}\nKontrollera med \`git diff\` vilka paket som tillkommit.`);
        }
        break;
      }
      case "add":
        await checkAdd(call, input, asks, denies, autoNotes);
        break;
    }
  }

  if (denies.length) decide("deny", `npm-vakten: ${denies.join("\n\n")}`);
  if (pending.length && typeof input.tool_use_id === "string") {
    session.pending[input.tool_use_id] = pending;
    writeSessionState(input.session_id, session);
  }
  if (asks.length) {
    decide("ask", `npm-vakten – det här laddas ner:\n\n${asks.join("\n\n")}\n\n` +
      "Godkänner du det här frågar vakten inte om samma versioner igen i den här sessionen.");
  }
  decide("allow", `npm-vakten godkände automatiskt: ${autoNotes.join(" ")}`,
    `npm-vakten godkände installationen automatiskt (betrott och granskat):\n${autoNotes.join("\n")}\n` +
      "Nämn kort för användaren vad som installerades.");
}

async function checkAdd(call, input, asks, denies, autoNotes) {
  const parsed = call.specs.map(parseSpec);
  const bad = parsed.filter((p) => p.error);
  if (bad.length) {
    asks.push(`"${call.raw}" hämtar paket utanför den vanliga granskningen:\n${bad.map((b) => `    ${b.error}`).join("\n")}`);
    return;
  }

  let facts;
  try {
    facts = await Promise.all(parsed.map((p) => packageFacts(p.name, p.want, p.wantType)));
  } catch (err) {
    asks.push(`"${call.raw}": kunde inte hämta uppgifter från npm-registret (${err.message}). Inget är granskat.`);
    return;
  }
  const missing = facts.filter((f) => f.error);
  if (missing.length) {
    denies.push(missing.map((f) => f.error).join("\n"));
    return;
  }

  const verdicts = securityVerdicts(input.transcript_path);
  const specs = facts.map((f) => `${f.name}@${f.version}`);
  const unreviewed = specs.filter((s) => !verdicts.has(s));
  const rejected = specs.filter((s) => verdicts.get(s)?.verdict === "AVVISAD");
  const summary = facts.map((f) => summarize(f, { trusted: trusted.has(f.name), verdict: verdicts.get(`${f.name}@${f.version}`)?.verdict })).join("\n");

  if (rejected.length) {
    denies.push(`Säkerhetsagenten avvisade ${rejected.map((s) => `${s} (${verdicts.get(s).reason || "inget skäl angivet"})`).join(", ")}. ` +
      "Installera inte. Berätta för användaren varför och föreslå ett alternativ.");
    return;
  }
  if (unreviewed.length) {
    denies.push(`Ingen beroendegranskning för ${unreviewed.join(", ")} i den här sessionen.\n${REVIEW_HOWTO(unreviewed)}\n\nFakta från registret:\n${summary}`);
    return;
  }

  const why = [];
  const registry = customRegistry();
  if (registry) why.push(`projektet hämtar paket från ett annat register: ${registry}`);
  if (call.unsafeFlags.length) why.push(`okända flaggor: ${call.unsafeFlags.join(" ")}`);
  const earlier = new Set(session.packages);
  const again = [];
  for (const f of facts) {
    const id = `${f.name}@${f.version}`;
    pending.push(id);
    if (earlier.has(id)) { again.push(id); continue; } // redan installerat i sessionen, med ditt eller vaktens godkännande
    // Borta-läget (auto-pilot.sh --borta, som sätter CLAUDE_AUTOPILOT_AWAY i hookens miljö – agenten kan inte ändra den):
    // granskade paket behöver inte stå på listan, men alla övriga krav nedan gäller. Se beslut 16.
    if (!trusted.has(f.name) && process.env.CLAUDE_AUTOPILOT_AWAY !== "1") why.push(`${f.name} finns inte på betrodda listan`);
    if (f.ageDays === null || f.ageDays < MIN_AGE_DAYS) {
      why.push(`${id} är bara ${f.ageDays ?? "?"} dagar gammal (gräns ${MIN_AGE_DAYS})${f.olderStable ? `. ${f.name}@${f.olderStable} är äldre och skulle kunna godkännas automatiskt` : ""}`);
    }
    if (Object.keys(f.installScripts).length) why.push(`${id} kör installationsskript`);
    if (f.publisherChanged) why.push(`${id} har en annan utgivare än förra versionen`);
    if (f.deprecated) why.push(`${id} är föråldrad`);
    if (process.env.CLAUDE_AUTOPILOT_AWAY === "1" && !trusted.has(f.name)) {
      // Ersätter listan i borta-läget: paketet ska ha funnits ett tag och användas av många.
      if ((f.weeklyDownloads ?? 0) < AWAY_MIN_WEEKLY_DOWNLOADS)
        why.push(`${f.name} har ${f.weeklyDownloads ?? "okänt antal"} nedladdningar i veckan (borta-läget kräver ${AWAY_MIN_WEEKLY_DOWNLOADS} för paket utanför listan)`);
      if (f.packageAgeDays === null || f.packageAgeDays < AWAY_MIN_PACKAGE_AGE_DAYS)
        why.push(`${f.name} är ${f.packageAgeDays ?? "?"} dagar gammalt som paket (borta-läget kräver ${AWAY_MIN_PACKAGE_AGE_DAYS} för paket utanför listan)`);
    }
  }

  if (why.length) {
    asks.push(`${summary}\n\nSäkerhetsagenten har granskat och godkänt. Frågar ändå eftersom:\n${why.map((w) => `    – ${w}`).join("\n")}\n` +
      "Beroendens egna beroenden granskas inte ett och ett. Kör `npm audit --omit=dev` efteråt.");
  } else {
    autoNotes.push(again.length ? `${summary}\n(${again.join(", ")} har redan godkänts i den här sessionen.)` : summary);
  }
}

try {
  await main();
} catch (err) {
  decide("ask", `npm-vakten kunde inte kontrollera kommandot (${err?.message ?? err}). Godkänn bara om du vet vad som laddas ner.`);
}
