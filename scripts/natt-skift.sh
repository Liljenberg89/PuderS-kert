#!/usr/bin/env bash
# Natt-skift: låt loopen jobba medan du är borta. Samma sak som ./scripts/auto-pilot.sh --borta.
# Hanteras centralt av samma-skrot. Ändringar görs där.
#
#   npm run natt-skift                         standard: 20 varv, stannar vid 90 % av användningsgränsen
#   npm run natt-skift -- 40                   fler varv
#   AUTOPILOT_RESUME=1 npm run natt-skift      väntar ut gränsen och fortsätter i stället för att stanna
#   caffeinate -i npm run natt-skift           Mac: håll datorn vaken
#   ./scripts/natt-skift.sh [MAX_VARV]         samma sak utan npm
#
# Pushar och öppnar en utkast-PR efter egna kontroller, och skriver plan/nasta-steg.md när den stannar.
# Alla inställningar och avslutningskoder: se scripts/auto-pilot.sh och README ("Natt-skift").
set -uo pipefail
# Överlämningen visar samma kommando som du startade med.
if [ "${npm_lifecycle_event:-}" = "natt-skift" ]; then
  export AUTOPILOT_LAUNCHER="npm run natt-skift --"
else
  export AUTOPILOT_LAUNCHER="./scripts/natt-skift.sh"
fi
exec "$(dirname "$0")/auto-pilot.sh" --borta "${1:-20}"
