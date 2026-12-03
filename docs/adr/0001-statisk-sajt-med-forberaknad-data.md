# 0001. Statisk sajt med förberäknad data i stället för Express-backend och MongoDB

- Status: accepterad
- Datum: 2026-12-03

## Kontext

PuderSäkert visar historisk snöstatistik per ort och vecka. Källan är Open-Meteos archive-API (ERA5). Historiken ändras bara en gång per år, när en säsong är slut. Prognoser är uttryckligen utanför scope i v1 (se `plan/prd.md`).

Den första versionen hämtade 10–15 års data live från Open-Meteo per anrop via en Express-backend och cachade i minnet. Det krävde en cache-värmare, fördröjningar mellan anropen och retry vid 429, och första besöket efter en omstart blev långsamt. Open-Meteos gratisgräns (10 000 viktade anrop per dygn) gör hämtning vid körning till en risk när trafiken växer. Standarden (`.claude/rules/standard/general.md`) föreskriver Express 5 + MongoDB + `packages/shared`.

## Beslut

Vi bygger PuderSäkert som en **statisk, förrenderad sajt utan backend**:

- Ett dataskript (`npm run data:build`, i `scripts/data`) hämtar timdata från Open-Meteo, räknar ut veckoaggregat per ort och säsong och skriver JSON till `data/`, som committas. Det körs manuellt eller i en schemalagd GitHub Action en gång per år.
- Webben (`apps/web`, React Router v7 framework-läge med `prerender`) läser datan vid bygget och räknar ut måtten i webbläsaren.
- Domänlogik, ortdata och zod-scheman ligger i `packages/core`, som används av både skriptet och webben. Namnet är `core` och inte `shared`, eftersom paketet innehåller logik och inte bara kontrakt.
- Ingen databas. Ortlistan är en versionshanterad fil.

## Alternativ som övervägdes

- **Behålla Express med cache i minnet** (som v1). För: finns redan. Emot: drift, rate limits, kallstarter och komplexitet för data som ändras en gång per år.
- **Express + MongoDB med förberäknad data.** För: följer standarden. Emot: en server och en databas att drifta och betala för, utan att någon dynamik behövs.
- **Serverless-funktioner som räknar på begäran.** För: ingen server som alltid körs. Emot: samma problem med rate limits och kallstarter, och SEO kräver ändå förrendering.

## Konsekvenser

- Lättare: gratis statisk hosting, snabb sajt utan laddningstillstånd, ingen drift, förrenderad HTML för SEO, ingen exponering mot Open-Meteos kvot från användarnas trafik.
- Svårare: ny data kräver en ny build och deploy. Första hämtningen (cirka 12 000 viktade anrop) måste spridas över flera dygn, och skriptet måste därför kunna återupptas.
- Följs upp: prognoser (v2) blir en separat serverless-funktion. Det ändrar inte det här beslutet för historiken. Blir sajten kommersiell måste datakällan ses över, eftersom Open-Meteos gratis-API bara är för icke-kommersiellt bruk.
- Standardens regler för backend och Mongoose (`backend.md`) och agenten `database` är inte aktuella. TanStack Query behövs inte, eftersom ingen serverdata hämtas vid körning.
