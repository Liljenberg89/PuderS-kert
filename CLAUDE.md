# PuderSäkert

<!--
  Projektets egen fil. Skrivs aldrig över när standarden uppdateras.
  Den gemensamma standarden laddas automatiskt från .claude/rules/standard/.
  Håll filen kort (under ~100 rader). Den läses in i varje session.
-->

## Vad det är

Räknar ut vilka veckor som oftast ger mest puder/nysnö, ort för ort, för skidorter i Norden och Alperna. Historisk snödata och prognoser kommer från Open-Meteo.

## Regler som aldrig bryts

Inga utöver standarden.

Vill du bryta mot en regel? Säg det och fråga först.

## Avvikelser från standarden

> **Remake pågår** (`plan/prd.md`). Målstrukturen är en statisk sajt utan backend och databas, med npm workspaces `apps/web`, `packages/core`, `scripts/data` och `data/`. Se [ADR 0001](docs/adr/0001-statisk-sajt-med-forberaknad-data.md). Punkterna nedan beskriver den gamla koden tills den tas bort i leverans 4.

- **Struktur:** `backend/` (Express 5 + TypeScript) och `frontend/` (React + Vite + TypeScript) med **egna `package.json`**. Inga npm workspaces, inget `apps/`. Rot-`package.json` har bara skript som delegerar (`npm run check`, `typecheck`, `lint`, `build`, `install:all`).
- **Ingen databas.** Ingen MongoDB/Mongoose. Ortlistan är statisk (`backend/src/data/resorts.ts`), och väderdata hämtas och cachas i minnet från Open-Meteo.
- **Backend är platt och funktionsindelad:** `routes/` + `services/` + `data/` + `utils/`. Ingen lager- eller modulstruktur (`src/modules/<modul>/`) förrän skalan kräver det.
- **Backend kör `tsx`** i dev (inte `ts-node`, som inte fungerar med TypeScript 7).
- **Frontend använder inte TanStack Query** än. Anrop går via `frontend/src/api.ts` och Vite-proxyn `/api` → `localhost:3000`.
- **Tester saknas än.** `npm run check` kör unicode-kontroll, typecheck och lint, men inga tester. Lägg till Vitest innan första `/implement-task`.

## Domänbegrepp

- **Ort (resort):** skidort med id och koordinater i `resorts.ts`. Klienten skickar alltid `resortId`, aldrig lat/lon.
- **Vecka:** ISO-vecka. Vintersäsongen är v.40–v.17.
- **Puder/nysnö:** snöfall i cm från Open-Meteos archive-API (reanalys ERA5, ~9 km rutnät). Duger för att ranka veckor relativt varandra, men inte för exakta cm.

## Agenter

- `ui-designer` för allt som syns på sidan.
- `security` för nya externa API-anrop, beroenden och allt som tar emot användarinput i backend.
- `database` är inte aktuell förrän projektet får en databas.

## Lokalt

```bash
npm install                        # v2-workspaces (packages/core m.fl.)
npm run check                      # unicode, format, typecheck, lint, test (bara v2, inte backend/ och frontend/)

# Gamla v1 (tas bort i T23), egna node_modules:
cd backend && npm ci && npm run dev     # API på :3000
cd frontend && npm ci && npm run dev    # Vite, proxar /api till backend
```

`npx --no <verktyg>` kör inte verktyget med npm 11 här (skriver bara ut npm-versionen). Använd npm-skript eller `./node_modules/.bin/<verktyg>`.

## Lärdomar

<!--
  Lägg till en rad när agenten gör samma misstag två gånger.
  Gäller lärdomen alla projekt? Flytta den till claude-standard i stället.
-->
