# PuderSäkert

## Vad det är

Räknar ut vilka veckor som oftast ger puder, ort för ort, för 40 skidorter i Norden och Alperna. Historisk snödata kommer från Open-Meteo (ERA5). Ingen prognos i v1.

## Regler som aldrig bryts

Inga utöver standarden.

Vill du bryta mot en regel? Säg det och fråga först.

## Avvikelser från standarden

- **Statisk sajt utan backend och databas** ([ADR 0001](docs/adr/0001-statisk-sajt-med-forberaknad-data.md)). Ingen Express, ingen MongoDB, ingen TanStack Query. Datan förberäknas av ett skript, committas i `data/` och importeras statiskt vid bygget.
- **Struktur:** npm workspaces `apps/web` (React Router v8 i framework-läge, `ssr: false` + `prerender`), `packages/core` (domänlogik, ortlista, zod-scheman) och `scripts/data` (hämtning och aggregering). `data/` är en vanlig katalog. Det finns inget `apps/api` och inget `packages/shared`.
- **`packages/core` i stället för `packages/shared`:** huvudingången är fri från zod (ESLint-regel). Scheman importeras via `@pudersakert/core/schemas` och får inte användas i `apps/web/app`, så att zod inte hamnar i klientbunten.
- **Webben organiseras under `apps/web/app/`** (React Routers konvention) med `features/<feature>/`, `components/`, `lib/`, `routes/` och `styles/`.
- **Open-Meteo-hämtningen** (modell `era5_seamless`, UTC, ett anrop per ort × säsong, viktbudget) beskrivs i [ADR 0002](docs/adr/0002-open-meteo-hamtning.md).

## Domänbegrepp

- **Ort (resort):** skidort i `packages/core/src/resorts.ts` med id (används i URL:er och får aldrig ändras), land, region, koordinater samt dal- och topphöjd.
- **Mäthöjd:** `round((bas + topp) / 2)`. Snöfallet hämtas för den höjden.
- **Säsong:** v.40 år N till v.17 år N+1, etikett `"2024/25"`. Vecka 53 räknas in i vecka 52. Bara avslutade säsonger räknas.
- **Puderdag:** minst `POWDER_THRESHOLD_CM` på 24 timmar i följd som slutar det dygnet, där minst hälften föll samma dygn. Lokal tid för orten.
- **Torrt puder:** puderdag där snön föll vid högst `DRY_POWDER_MAX_C` (−5 °C) i snitt, viktat med snöfallet per timme.
- **Pudersäkerhet:** andel av de senaste N säsongerna (5/10/20) med minst en puderdag i vald vecka eller vecka-intervall, visat som "X av N år". Median-cm är andra sorteringsnyckel.
- **Datan är modellerad** (ERA5, ~25–30 km). Den duger för att jämföra veckor och orter, inte för exakta cm.

## Agenter

- `ui-designer` för allt som syns på sidan. Identiteten "Snöalmanacka" beskrivs i `plan/visual-identity.md` och tokens i `apps/web/app/styles/tokens.css`.
- `security` för nya externa API-anrop, nya beroenden och ändringar i dataskriptets hämtning.
- `backend` och `database` är inte aktuella (ingen server, ingen databas).

## Lokalt

```bash
npm install
npm run check             # unicode, format, typecheck, lint, test (Vitest)
npm run dev               # webben på :5173
npm run build             # förrendera till apps/web/build/client och kontrollera bygget
npm run e2e               # Playwright (axe, tangentbord, 360 px, externa anrop) mot bygget

npm run data:build -- --dry-run   # plan och vikt för datahämtningen, utan nätverk
npm run data:build                # hämta (cachas i .cache/), bygg data/ och kalibreringsrapporten
npm run data:build -- --report-only
```

- Den fulla hämtningen tar ungefär 2 dygn på grund av Open-Meteos dygnskvot. Kör kommandot igen tills det slutar med exit 0. Exit 2 betyder att kvoten är slut.
- `npm run e2e` använder installerad Edge lokalt och Chromium i CI.

## Lärdomar

- `npx --no <verktyg>` kör inte verktyget med npm 11 här, utan skriver bara ut npm-versionen. Använd npm-skript eller `./node_modules/.bin/<verktyg>`.
- npm 11 blockerar esbuilds postinstall. Vite, tsx och React Router fungerar ändå, så skriptet är medvetet inte godkänt.
- Prettier formaterar om filer efter varje redigering. Skriptade sök-och-ersätt måste matcha den formaterade koden.
