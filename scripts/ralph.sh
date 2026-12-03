#!/usr/bin/env bash
# Ralph-loop: kör Claude Code en uppgift i taget från plan/tasks.md.
# Hanteras centralt av claude-standard. Ändringar görs där.
#
# Användning:
#   ./scripts/ralph.sh [MAX_VARV]            standard: 5 varv
#   caffeinate -i ./scripts/ralph.sh 20      Mac: håll datorn vaken
#
# Miljövariabler:
#   RALPH_WAIT=1800         sekunder att vänta när sessionsgränsen nåtts (30 min)
#   RALPH_MAX_WAITS=16      max antal väntor innan loopen ger upp (16 × 30 min = 8 h)
#   RALPH_MAX_STALLS=2      avbryt efter så här många varv i rad utan ny commit
#   RALPH_ALLOW_DIRTY=1     tillåt start med ocommittade ändringar
#   RALPH_ALLOW_MAIN=1      tillåt körning på main/master (avråds)
#   RALPH_ALLOW_SECRETS=1   tillåt körning trots .env-filer i arbetskopian (avråds, se nedan)
#
# Avslutningskoder: 0 klar/max varv · 1 fel · 2 veckogräns/gav upp att vänta · 3 blockerad · 4 ingen framdrift

set -uo pipefail
cd "$(dirname "$0")/.." || exit 1

MAX=${1:-5}
WAIT=${RALPH_WAIT:-1800}
MAX_WAITS=${RALPH_MAX_WAITS:-16}
MAX_STALLS=${RALPH_MAX_STALLS:-2}
LOG=plan/ralph.log

# Verktyg som loopen får använda utan att fråga. Allow-reglerna i .claude/settings.json läggs till av
# Claude Code, och deny/ask-reglerna och hooks (guard-bash, protect-files) gäller också. Ask betyder
# "nekas" här, eftersom ingen kan svara. Håll listan snäv: bara de npm-skript som behövs för att verifiera.
ALLOWED_TOOLS="Read,Edit,Write,Glob,Grep,\
Bash(npm run check),Bash(npm run typecheck),Bash(npm run lint),Bash(npm run format),\
Bash(npm run format:check),Bash(npm run check:unicode),Bash(npm run build),\
Bash(npm test),Bash(npm test -- *),Bash(npm test -w *),\
Bash(npx --no vitest *),Bash(npx --no tsc *),Bash(npx --no prettier *),\
Bash(git status),Bash(git status *),Bash(git diff),Bash(git diff *),Bash(git log *),Bash(git show *),\
Bash(git add *),Bash(git commit *)"
# Ingen nätverksåtkomst, inga underagenter (de skulle ärva samma frihet utan tillsyn).
DISALLOWED_TOOLS="WebFetch,WebSearch,Agent,Task"

log() { echo "[$(date '+%Y-%m-%d %H:%M:%S')] $*" | tee -a "$LOG"; }
die() { log "$1"; exit "${2:-1}"; }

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
if [[ "$branch" == "main" || "$branch" == "master" ]] && [ "${RALPH_ALLOW_MAIN:-0}" != "1" ]; then
  die "Du står på '$branch'. Skapa en branch först: git checkout -b feat/<namn>"
fi

if [ -n "$(git status --porcelain -- . ':(exclude)plan/ralph.log')" ] && [ "${RALPH_ALLOW_DIRTY:-0}" != "1" ]; then
  die "Det finns ocommittade ändringar. Committa eller stasha dem först (eller sätt RALPH_ALLOW_DIRTY=1 för att låta agenten fortsätta på dem)."
fi

# Hemligheter i arbetskopian: hooks och regler är skyddsräcken, ingen säkerhetsgräns. En loop utan tillsyn
# bör köras i en kopia utan riktiga nycklar (t.ex. en separat klon, en container eller en devcontainer).
secrets=$(find . -maxdepth 4 -name node_modules -prune -o -type f -iname '.env*' ! -iname '.env.example' -print 2>/dev/null | head -n 5)
if [ -n "$secrets" ] && [ "${RALPH_ALLOW_SECRETS:-0}" != "1" ]; then
  die "Hittade filer med hemligheter: $(echo "$secrets" | tr '\n' ' ')
Kör loopen i en kopia utan dem (rekommenderas), eller sätt RALPH_ALLOW_SECRETS=1 om du accepterar risken."
fi

EXTRA_FLAGS=()
# Nyare Claude Code: neka allt som skulle kräva en människa i stället för att vänta, och säg åt Claude att inte försöka igen.
if claude --help 2>/dev/null | grep -q -- '--permission-prompts'; then
  EXTRA_FLAGS+=(--permission-prompts none)
fi

start_sha=$(git rev-parse HEAD)
summary() {
  echo
  log "Sammanfattning – commits under körningen:"
  git --no-pager log --oneline "$start_sha"..HEAD | tee -a "$LOG"
  echo "Granska innan merge: git diff $(git rev-parse --short "$start_sha")..HEAD  ·  /review-branch i Claude Code"
}
trap summary EXIT

# ---------- Loopen ----------
log "Startar ralph på '$branch' (max $MAX varv)."
i=1; waits=0; stalls=0
while [ "$i" -le "$MAX" ]; do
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
  if echo "$last_lines" | grep -qiE "(you've|you have) hit your [a-z]+ limit"; then
    waits=$((waits + 1))
    [ "$waits" -gt "$MAX_WAITS" ] && die "Gränsen har inte släppt efter $MAX_WAITS försök. Avbryter." 2
    reset=$(echo "$last_lines" | grep -oiE "resets [^\"]+" | head -n1)
    log "Användningsgräns nådd (${reset:-okänd återställning}). Väntar $((WAIT / 60)) min, försök $waits/$MAX_WAITS."
    sleep "$WAIT"
    continue # samma varv igen
  fi
  waits=0

  [ "$code" -ne 0 ] && die "Claude avslutade med fel (exit $code). Se $LOG." 1

  if echo "$out" | grep -q "<BLOCKERAD>"; then
    die "Agenten är blockerad. Läs '## BLOCKERAD' i plan/progress.md." 3
  fi

  if echo "$out" | grep -q "<KLAR>"; then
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
