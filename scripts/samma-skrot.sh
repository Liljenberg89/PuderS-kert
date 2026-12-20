#!/usr/bin/env bash
# Uppdaterar samma-skrot i det här projektet. Samma sak som ~/samma-skrot/install.sh <projekt> --update,
# men hittar samma-skrot själv, hämtar senaste versionen och kontrollerar läget först.
# Hanteras centralt av samma-skrot. Ändringar görs där.
#
#   npm run samma-skrot                    hämta senaste samma-skrot och uppdatera
#   npm run samma-skrot -- --dry-run       visa vad som skulle ändras i projektet, utan att ändra det
#   npm run samma-skrot -- --no-pull       använd samma-skrot som den ligger, utan git pull
#   npm run samma-skrot -- --force         kör trots ocommittade ändringar i projektet
#
# Var samma-skrot ligger: $SAMMA_SKROT_DIR, annars sökvägen som install.sh sparade i
# .claude/.samma-skrot-dir (ignoreras av git), annars ~/samma-skrot.
#
# Körs bara av människan i en vanlig terminal, inte av Claude: uppdateringen skriver över
# standardens skyddsräcken (hooks, behörigheter, skript).

# Allt ligger i en funktion som anropas på sista raden. install.sh skriver över just den här filen
# medan den körs, och bash läser annars skriptet rad för rad från disk.
main() {
  set -euo pipefail

  if [ "${CLAUDECODE:-}" = "1" ] || [ "${CLAUDE_AUTOPILOT:-}" = "1" ]; then
    echo "samma-skrot: uppdateringen ändrar standardens skyddsräcken och körs därför inte inifrån Claude Code." >&2
    echo "Kör 'npm run samma-skrot' i en vanlig terminal." >&2
    return 1
  fi

  local project dry=0 pull=1 force=0 arg
  project="$(cd "$(dirname "$0")/.." && pwd)"
  for arg in "$@"; do
    case "$arg" in
      --dry-run) dry=1 ;;
      --no-pull) pull=0 ;;
      --force) force=1 ;;
      -h|--help) sed -n '2,15p' "$0"; return 0 ;;
      *) echo "samma-skrot: okänt argument: $arg" >&2; return 1 ;;
    esac
  done

  # ---------- Hitta samma-skrot ----------
  local dir="${SAMMA_SKROT_DIR:-}"
  if [ -z "$dir" ] && [ -f "$project/.claude/.samma-skrot-dir" ]; then
    dir="$(head -n 1 "$project/.claude/.samma-skrot-dir")"
  fi
  [ -n "$dir" ] || dir="$HOME/samma-skrot"
  if [ ! -f "$dir/install.sh" ] || [ ! -d "$dir/template" ]; then
    echo "samma-skrot: hittar inte samma-skrot i $dir." >&2
    echo "Klona repot dit, eller ange var det ligger: SAMMA_SKROT_DIR=/sökväg/till/samma-skrot npm run samma-skrot" >&2
    return 1
  fi
  [ "$dir" != "$project" ] || { echo "samma-skrot: det här är samma-skrot själv." >&2; return 1; }

  # ---------- Projektet ska vara rent ----------
  # Annars blandas uppdateringen ihop med ditt eget arbete i diffen.
  if [ "$dry" = 0 ] && [ "$force" = 0 ] && git -C "$project" rev-parse --git-dir >/dev/null 2>&1; then
    if [ -n "$(git -C "$project" status --porcelain)" ]; then
      echo "samma-skrot: projektet har ocommittade ändringar. Committa eller stasha först, så att uppdateringen blir en egen commit." >&2
      echo "(Kör med -- --force om du ändå vill fortsätta.)" >&2
      return 1
    fi
  fi

  # ---------- Hämta senaste samma-skrot ----------
  if [ "$pull" = 1 ] && git -C "$dir" rev-parse --git-dir >/dev/null 2>&1; then
    if [ -n "$(git -C "$dir" status --porcelain)" ]; then
      echo "samma-skrot: $dir har egna ändringar som inte är committade. Hoppar över git pull och använder det som ligger där."
    elif ! git -C "$dir" rev-parse --abbrev-ref '@{upstream}' >/dev/null 2>&1; then
      echo "samma-skrot: branchen i $dir har ingen upstream. Hoppar över git pull."
    else
      echo "Hämtar senaste samma-skrot ($(git -C "$dir" rev-parse --abbrev-ref HEAD))…"
      if ! git -C "$dir" pull --ff-only --quiet; then
        echo "samma-skrot: git pull gick inte att göra som fast-forward. Lös det i $dir, eller kör med -- --no-pull." >&2
        return 1
      fi
    fi
  fi

  local before after
  before="$(cat "$project/.claude/.standard-version" 2>/dev/null || echo "okänd")"
  after="$(cat "$dir/VERSION" 2>/dev/null || echo "okänd")"
  echo "samma-skrot: $before → $after"
  echo

  if [ "$dry" = 1 ]; then
    bash "$dir/install.sh" "$project" --update --dry-run
    return 0
  fi
  bash "$dir/install.sh" "$project" --update

  echo
  if git -C "$project" rev-parse --git-dir >/dev/null 2>&1; then
    git -C "$project" status --short
  fi
  echo
  echo "Läs vad som ändrats och om något kräver manuella steg: $dir/CHANGELOG.md"
  echo "Committa sedan: git add -A && git commit -m \"chore: update samma-skrot to $after\""
  echo "Starta om Claude Code om den är igång, så att nya hooks och behörigheter laddas."
}
main "$@"; exit $?
