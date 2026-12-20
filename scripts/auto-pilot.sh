#!/usr/bin/env bash
# Auto-pilot: kör Claude Code en uppgift i taget från plan/tasks.md.
# Hanteras centralt av samma-skrot. Ändringar görs där.
#
# Användning:
#   ./scripts/auto-pilot.sh [MAX_VARV]            standard: 5 varv
#   caffeinate -i ./scripts/auto-pilot.sh 20      Mac: håll datorn vaken
#   ./scripts/natt-skift.sh 20                samma som --borta (rekommenderat sätt att starta det)
#   ./scripts/auto-pilot.sh --borta 20            borta-läget: pushar och öppnar utkast-PR efter egna kontroller,
#                                            pausar vid 90 % av användningsgränsen (se README, "Borta-läget")
#
# Miljövariabler:
#   AUTOPILOT_WAIT=1800         sekunder att vänta när sessionsgränsen nåtts (30 min)
#   AUTOPILOT_MAX_WAITS=16      max antal väntor innan loopen ger upp (16 × 30 min = 8 h)
#   AUTOPILOT_MAX_STALLS=2      avbryt efter så här många varv i rad utan ny commit
#   AUTOPILOT_ALLOW_DIRTY=1     tillåt start med ocommittade ändringar
#   AUTOPILOT_ALLOW_MAIN=1      tillåt körning på main/master (avråds)
#   AUTOPILOT_ALLOW_SECRETS=1   tillåt körning trots .env-filer i arbetskopian (avråds, se nedan)
#   Bara med --borta:
#   AUTOPILOT_PAUSE_AT=90       pausa när sessions- eller veckogränsen är så här många procent använd
#   AUTOPILOT_RESUME=1          vänta tills användningen sjunkit och fortsätt, i stället för att stanna vid pausen
#   AUTOPILOT_MAX_PUSH_LINES=1500, AUTOPILOT_MAX_PUSH_FILES=60   storleksgräns per push (scripts/check-push.mjs)
#
# Avslutningskoder: 0 klar/max varv · 1 fel · 2 veckogräns/gav upp att vänta · 3 blockerad · 4 ingen framdrift
#                   5 pausad vid användningsgränsen (--borta)

set -uo pipefail
cd "$(dirname "$0")/.." || exit 1

MAX=5
BORTA=0
for arg in "$@"; do
  case "$arg" in
    --borta) BORTA=1 ;;
    ''|*[!0-9]*) echo "Okänt argument: $arg (användning: ./scripts/auto-pilot.sh [--borta] [MAX_VARV])"; exit 1 ;;
    *) MAX=$arg ;;
  esac
done
PAUSE_AT=${AUTOPILOT_PAUSE_AT:-90}
HANDOFF=plan/nasta-steg.md
WAIT=${AUTOPILOT_WAIT:-1800}
MAX_WAITS=${AUTOPILOT_MAX_WAITS:-16}
MAX_STALLS=${AUTOPILOT_MAX_STALLS:-2}
LOG=plan/auto-pilot.log

# Verktyg som loopen får använda utan att fråga. Allow-reglerna i .claude/settings.json läggs till av
# Claude Code, och deny/ask-reglerna och hooks (guard-bash, guard-npm, protect-files) gäller också. Ask betyder
# "nekas" här, eftersom ingen kan svara. Håll listan snäv: bara de npm-skript som behövs för att verifiera.
# npm install styrs av guard-npm: granskade, betrodda paket installeras, allt annat nekas och loopen blockerar.
# Agent(security) behövs för beroendegranskningen. guard-agent stoppar alla andra underagenter (CLAUDE_AUTOPILOT=1).
ALLOWED_TOOLS="Read,Edit,Write,Glob,Grep,Agent(security),\
Bash(npm view *),Bash(node .claude/hooks/package-report.mjs *),\
Bash(npm run check),Bash(npm run typecheck),Bash(npm run lint),Bash(npm run format),\
Bash(npm run format:check),Bash(npm run check:unicode),Bash(npm run check:tokens),Bash(npm run build),\
Bash(npm test),Bash(npm test -- *),Bash(npm test -w *),\
Bash(npx --no vitest *),Bash(npx --no tsc *),Bash(npx --no prettier *),\
Bash(git status),Bash(git status *),Bash(git diff),Bash(git diff *),Bash(git log *),Bash(git show *),\
Bash(git add *),Bash(git commit *)"
# Ingen webbåtkomst. Underagenter: bara security (se ovan och guard-agent.mjs).
DISALLOWED_TOOLS="WebFetch,WebSearch"
export CLAUDE_AUTOPILOT=1

log() { echo "[$(date '+%Y-%m-%d %H:%M:%S')] $*" | tee -a "$LOG"; }
STOP_REASON=""
die() { STOP_REASON="$1"; log "$1"; exit "${2:-1}"; }

# Sant om svarets sista icke-tomma rad är exakt signalen (t.ex. <KLAR>), bortsett från blanktecken.
# En signal som bara nämns i en mening ("<KLAR> gäller inte än") räknas alltså inte.
signal() {
  printf '%s\n' "$2" | tr -d '\r' | awk 'NF { last = $0 } END { gsub(/^[ \t]+|[ \t]+$/, "", last); exit !(last == sig) }' sig="$1"
}

# ---------- Förkontroller ----------
command -v claude >/dev/null || die "Hittar inte 'claude' (Claude Code) i PATH."
git rev-parse --git-dir >/dev/null 2>&1 || die "Inte ett git-repo."
[ -f plan/prompt.md ] || die "plan/prompt.md saknas."
# Öppna kryssrutor, utanför HTML-kommentarer (formatexempel räknas inte).
open_tasks() {
  [ -f plan/tasks.md ] || { echo 0; return; }
  awk '{ line = $0
         while (1) {
           if (incomment) { e = index(line, "-->"); if (!e) { line = ""; break } line = substr(line, e + 3); incomment = 0 }
           s = index(line, "<!--"); if (!s) break
           rest = substr(line, s + 4); e = index(rest, "-->")
           if (e) line = substr(line, 1, s - 1) substr(rest, e + 3); else { line = substr(line, 1, s - 1); incomment = 1; break }
         }
         if (line ~ /^[ \t]*- \[ \]/) n++ }
       END { print n + 0 }' plan/tasks.md
}
[ "$(open_tasks)" -gt 0 ] || { echo "Inga öppna uppgifter i plan/tasks.md. Kör /prd-to-tasks först."; exit 0; }

branch=$(git rev-parse --abbrev-ref HEAD)
if [[ "$branch" == "main" || "$branch" == "master" ]] && { [ "${AUTOPILOT_ALLOW_MAIN:-0}" != "1" ] || [ "$BORTA" = 1 ]; }; then
  die "Du står på '$branch'. Skapa en branch först: git checkout -b feat/<namn>"
fi

if [ -n "$(git status --porcelain -- . ':(exclude)plan/auto-pilot.log' ":(exclude)$HANDOFF")" ] && [ "${AUTOPILOT_ALLOW_DIRTY:-0}" != "1" ]; then
  die "Det finns ocommittade ändringar. Committa eller stasha dem först (eller sätt AUTOPILOT_ALLOW_DIRTY=1 för att låta agenten fortsätta på dem)."
fi

# Hemligheter i arbetskopian: hooks och regler är skyddsräcken, ingen säkerhetsgräns. En loop utan tillsyn
# bör köras i en kopia utan riktiga nycklar (t.ex. en separat klon, en container eller en devcontainer).
secrets=$(find . -maxdepth 4 -name node_modules -prune -o -type f -iname '.env*' ! -iname '.env.example' -print 2>/dev/null | head -n 5)
if [ -n "$secrets" ] && [ "${AUTOPILOT_ALLOW_SECRETS:-0}" != "1" ]; then
  die "Hittade filer med hemligheter: $(echo "$secrets" | tr '\n' ' ')
Kör loopen i en kopia utan dem (rekommenderas), eller sätt AUTOPILOT_ALLOW_SECRETS=1 om du accepterar risken."
fi

EXTRA_FLAGS=()
# Nyare Claude Code: neka allt som skulle kräva en människa i stället för att vänta, och säg åt Claude att inte försöka igen.
if claude --help 2>/dev/null | grep -q -- '--permission-prompts'; then
  EXTRA_FLAGS+=(--permission-prompts none)
fi

# ---------- Borta-läget ----------
# Agenten pushar aldrig själv (git push är en ask-regel och nekas i loopen). I borta-läget pushar skriptet efter
# varje varv med nya commits, men bara om `npm run check` och scripts/check-push.mjs går igenom. Sedan öppnas
# en utkast-PR. Mergen gör du. guard-npm släpper igenom granskade paket utanför betrodda listan (CLAUDE_AUTOPILOT_AWAY).
GH=0; PR_URL=""; PUSH_NOTE=""; USAGE_NOTE=""
if [ "$BORTA" = 1 ]; then
  export CLAUDE_AUTOPILOT_AWAY=1
  git remote get-url origin >/dev/null 2>&1 || die "Borta-läget kräver en remote som heter origin."
  if command -v gh >/dev/null && gh auth status >/dev/null 2>&1; then
    GH=1; PR_URL=$(gh pr view --json url --jq .url 2>/dev/null || true)
  else log "VARNING: gh saknas eller är inte inloggad (gh auth login). Loopen pushar men öppnar ingen PR."; fi
  [ -f scripts/check-push.mjs ] || die "scripts/check-push.mjs saknas. Kör install.sh --update."
  [ -f scripts/usage-probe.mjs ] || die "scripts/usage-probe.mjs saknas. Kör install.sh --update."
fi

# Hur mycket av gränsen är använt? Sätter USAGE_PCT (tomt om okänt) och USAGE_TEXT.
USAGE_PCT=""; USAGE_TEXT=""; usage_warned=0
read_usage() {
  local json
  json=$(node scripts/usage-probe.mjs 2>/dev/null) || json='{"known":false}'
  USAGE_PCT=$(printf '%s' "$json" | node -e 'let s="";process.stdin.on("data",c=>s+=c).on("end",()=>{try{const u=JSON.parse(s);process.stdout.write(u.known?String(u.max):"")}catch{}})')
  USAGE_TEXT=$(printf '%s' "$json" | node -e 'let s="";process.stdin.on("data",c=>s+=c).on("end",()=>{try{const u=JSON.parse(s);const f=(n,w)=>w?`${n} ${w.pct}%${w.resets?` (nollställs ${w.resets})`:""}`:null;process.stdout.write([f("session",u.session),f("vecka",u.week)].filter(Boolean).join(", "))}catch{}})')
  if [ -z "$USAGE_PCT" ] && [ "$usage_warned" = 0 ]; then
    usage_warned=1
    USAGE_NOTE="Användningen kunde inte läsas av, så loopen pausade bara när gränsen faktiskt nåddes. Felsök med: node scripts/usage-probe.mjs --debug"
    log "VARNING: kunde inte läsa av användningen. Pausar bara när gränsen nås. Felsök: node scripts/usage-probe.mjs --debug"
  fi
}
over_limit() { [ -n "$USAGE_PCT" ] && node -e 'process.exit(Number(process.argv[1]) >= Number(process.argv[2]) ? 0 : 1)' "$USAGE_PCT" "$PAUSE_AT"; }

check_usage() {
  [ "$BORTA" = 1 ] || return 0
  read_usage
  over_limit || return 0
  if [ "${AUTOPILOT_RESUME:-0}" = 1 ]; then
    local n=0
    while over_limit; do
      n=$((n + 1))
      [ "$n" -gt "$MAX_WAITS" ] && die "Användningen har inte sjunkit under $PAUSE_AT % efter $MAX_WAITS väntor ($USAGE_TEXT)." 2
      log "Pausar vid $PAUSE_AT %: $USAGE_TEXT. Väntar $((WAIT / 60)) min ($n/$MAX_WAITS)."
      sleep "$WAIT"
      read_usage
    done
    log "Användningen är nu $USAGE_TEXT. Fortsätter."
    return 0
  fi
  die "Pausad vid $PAUSE_AT % av användningsgränsen ($USAGE_TEXT)." 5
}

has_script() { node -e 'const s=JSON.parse(require("fs").readFileSync("package.json","utf8")).scripts||{};process.exit(s[process.argv[1]]?0:1)' "$1" 2>/dev/null; }

publish() {
  [ "$BORTA" = 1 ] || return 0
  local upstream ahead out
  upstream=$(git rev-parse --abbrev-ref --symbolic-full-name '@{u}' 2>/dev/null || true)
  if [ -n "$upstream" ]; then
    ahead=$(git rev-list --count "$upstream"..HEAD 2>/dev/null || echo 1)
    [ "$ahead" = 0 ] && return 0
  fi
  git fetch --quiet origin 2>/dev/null || true
  if has_script check; then
    if ! out=$(npm run check --silent 2>&1); then
      PUSH_NOTE="Inte pushat: npm run check fallerade. Kör det själv för att se felen."
      log "$PUSH_NOTE"; echo "$out" | tail -n 20 >> "$LOG"; return 0
    fi
  fi
  if ! out=$(node scripts/check-push.mjs 2>&1); then
    PUSH_NOTE="Inte pushat: $out"
    log "$PUSH_NOTE"; return 0
  fi
  if ! out=$(git push --quiet -u origin HEAD 2>&1); then
    PUSH_NOTE="Pushen avvisades av GitHub (har någon annan pushat till branchen?): $out"
    log "$PUSH_NOTE"; return 0
  fi
  PUSH_NOTE=""
  log "Pushade $branch."
  [ "$GH" = 1 ] || return 0
  PR_URL=$(gh pr view --json url --jq .url 2>/dev/null || true)
  local body; body=$(mktemp)
  {
    echo "Skapad av \`scripts/auto-pilot.sh --borta\` medan ingen var vid datorn. **Granska innan merge** – kör gärna \`/review-branch\`."
    echo; echo "## Commits"; git --no-pager log --format='- %s' "$start_sha"..HEAD
    echo; echo "Öppna uppgifter kvar i plan/tasks.md: $(open_tasks). Läget står i plan/progress.md."
  } > "$body"
  if [ -z "$PR_URL" ]; then
    if PR_URL=$(gh pr create --draft --head "$branch" --title "$branch (autopilot)" --body-file "$body" 2>&1); then
      log "Öppnade utkast-PR: $PR_URL"
    else
      log "Kunde inte öppna PR: $PR_URL"; PR_URL=""
    fi
  fi
  rm -f "$body"
}

# Överlämningen: vad som hände och exakt vad du skriver för att fortsätta.
write_handoff() {
  [ "$BORTA" = 1 ] || return 0
  {
    echo "# Nästa steg (natt-skift)"
    echo
    echo "Senast uppdaterad: $(date '+%Y-%m-%d %H:%M')"
    echo "Varför loopen stannade: ${STOP_REASON:-max antal varv ($MAX) nått}"
    echo "Branch: $branch · PR: ${PR_URL:-ingen än}"
    [ -n "$USAGE_TEXT" ] && echo "Användning vid stopp: $USAGE_TEXT"
    [ -n "$PUSH_NOTE" ] && { echo; echo "**Obs:** $PUSH_NOTE"; }
    [ -n "$USAGE_NOTE" ] && { echo; echo "**Obs:** $USAGE_NOTE"; }
    echo
    echo "## Gjort under körningen"
    git --no-pager log --format='- %s' "$start_sha"..HEAD
    echo
    echo "Öppna uppgifter kvar: $(open_tasks). Detaljer och eventuell blockering: plan/progress.md."
    echo
    echo "## Fortsätt"
    echo
    echo '```bash'
    if [ -n "${AUTOPILOT_LAUNCHER:-}" ]; then echo "$AUTOPILOT_LAUNCHER $MAX"; else echo "./scripts/auto-pilot.sh --borta $MAX"; fi
    echo '```'
  } > "$HANDOFF"
  log "Överlämning skriven till $HANDOFF."
}

start_sha=$(git rev-parse HEAD)
summary() {
  write_handoff
  echo
  log "Sammanfattning – commits under körningen:"
  git --no-pager log --oneline "$start_sha"..HEAD | tee -a "$LOG"
  echo "Granska innan merge: git diff $(git rev-parse --short "$start_sha")..HEAD  ·  /review-branch i Claude Code"
}
trap summary EXIT

# ---------- Loopen ----------
log "Startar auto-pilot på '$branch' (max $MAX varv)."
i=1; waits=0; stalls=0
[ "$BORTA" = 1 ] && log "Borta-läge: pushar och öppnar utkast-PR efter kontroller, pausar vid $PAUSE_AT %."

while [ "$i" -le "$MAX" ]; do
  check_usage
  log "=== Varv $i/$MAX ==="
  before=$(git rev-parse HEAD)

  # ${arr[@]+"${arr[@]}"}: en tom array ger annars "unbound variable" med set -u i macOS bash 3.2.
  out=$(claude -p "$(cat plan/prompt.md)" --allowedTools "$ALLOWED_TOOLS" --disallowedTools "$DISALLOWED_TOOLS" \
    ${EXTRA_FLAGS[@]+"${EXTRA_FLAGS[@]}"} 2>&1)
  code=$?
  echo "$out" | tee -a "$LOG"

  # Användningsgränser. CLI:ns meddelande ser ut som: "You've hit your session limit · resets 3:45pm".
  # Matcha bara de sista raderna och bara den formuleringen, så att ett svar som *handlar om*
  # t.ex. rate limiting inte får loopen att vänta i onödan.
  last_lines=$(echo "$out" | tail -n 5)
  if echo "$last_lines" | grep -qiE "hit your weekly limit"; then
    die "Veckogränsen är nådd. Loopen avbryts (att vänta 5 h hjälper inte). Se /usage för återställningstid." 2
  fi
  if echo "$last_lines" | grep -qiE "(you've|you have) hit your [a-z0-9-]+ limit"; then
    waits=$((waits + 1))
    [ "$waits" -gt "$MAX_WAITS" ] && die "Gränsen har inte släppt efter $MAX_WAITS försök. Avbryter." 2
    reset=$(echo "$last_lines" | grep -oiE "resets [^\"]+" | head -n1)
    log "Användningsgräns nådd (${reset:-okänd återställning}). Väntar $((WAIT / 60)) min, försök $waits/$MAX_WAITS."
    sleep "$WAIT"
    continue # samma varv igen
  fi
  waits=0

  [ "$code" -ne 0 ] && die "Claude avslutade med fel (exit $code). Se $LOG." 1

  [ "$(git rev-parse HEAD)" != "$before" ] && publish

  if signal "<BLOCKERAD>" "$out"; then
    die "Agenten är blockerad. Läs '## BLOCKERAD' i plan/progress.md." 3
  fi

  if signal "<KLAR>" "$out"; then
    STOP_REASON="Alla uppgifter i plan/tasks.md är klara."
    log "Alla uppgifter klara."
    exit 0
  fi

  # Framdriftskontroll: varje lyckat varv ska ge minst en commit.
  if [ "$(git rev-parse HEAD)" == "$before" ]; then
    stalls=$((stalls + 1))
    log "Ingen ny commit detta varv ($stalls/$MAX_STALLS)."
    [ "$stalls" -ge "$MAX_STALLS" ] && die "Ingen framdrift på $MAX_STALLS varv i rad. Avbryter för granskning." 4
  else
    stalls=0
  fi

  i=$((i + 1))
done

log "Max antal varv ($MAX) nått. Kör igen för att fortsätta."
