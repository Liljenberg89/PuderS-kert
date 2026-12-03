# Uppgifter: PuderSäkert v2 (remake)

<!--
  Källor: plan/prd.md (krav, AC) och plan/design.md (signaturer, format, algoritm).
  "Interaktiv: ja" = kräver användaren (beslut, godkännande, lång nätverkskörning eller ändring på main). Görs inte i ralph-loopen.
  Nya npm-paket kräver godkännande (se implement-task). Paketen i plan/design.md avsnitt 1 är förslag, inte förgodkända.
-->

## Leverans 1: grund och data

- [x] **T1 [devops]: Spara gamla versionen som v1-legacy**
  - Gör: committa de pågående ändringarna (cacheWarmer, OG-bild, robots, sitemap m.m.) på `main`, merga in `chore/claude-standard` och tagga `v1-legacy`. Skapa sedan `feat/v2-grund` från `main`.
  - Klart när: `git tag` visar `v1-legacy` och arbetsträdet är rent. (AC L1:1)
  - Interaktiv: ja

- [x] **T2 [devops]: Workspaces-skelett med verktyg**
  - Gör: rot-`package.json` med workspaces `apps/web`, `packages/core` och `scripts/data`, plus rot-skripten i design §1. Lägg till delad `tsconfig.base.json`, flat ESLint-config, Prettier med `.prettierignore` (`data/`, `.cache/`) och Vitest med `test.projects`. Skapa `packages/core` med `src/index.ts` och ett första test (t.ex. `SEASON_WEEKS` har 30 veckor i rätt ordning). Uteslut gamla `backend/` och `frontend/` från lint, format och typecheck tills de tas bort. Lägg `.cache/` i `.gitignore`. Uppdatera CI till `npm ci` + `npm run check`.
  - Klart när: `npm run check` kör unicode, format, typecheck, lint och test, och är grönt. (AC L1:2)

- [ ] **T3 [backend]: Ortdata, 40 orter med schema**
  - Gör: i `packages/core` skapas `schemas.ts` med `ResortSchema` och `ResortListSchema`, `resorts.ts` med de 40 orterna (inklusive `region`, `baseElevation`, `topElevation` och kontrollerade koordinater för skidområdet), samt `measurementElevation`, `timeZoneOf`, `getResort` och `TIME_ZONE_BY_COUNTRY`. Exporten `./schemas` läggs till enligt design §1.
  - Klart när: ett test validerar listan mot `ResortListSchema` (unika id, `top > base`, 40 st), och ett test för `measurementElevation` finns. (AC L1:3)

- [ ] **T4 [backend]: Säsong och vecka**
  - Gör: `isoWeekOf`, `seasonOf` (53 → 52, v.18–39 → null), `seasonLabel`, `parseSeasonLabel`, `seasonDateRange`, `seasonWeekIndex` och `lastCompletedSeason` (söndag v.17 + 7 dagar) i `packages/core`.
  - Klart när: tabelltester visar att 2024-12-30 → 2024/25, att v.53 räknas som 52, att v.18 → null, att 2026-12-03 ger senaste säsong 2025/26, och att `seasonDateRange` ger måndag v.40 till söndag v.17. (AC L1:5)

- [ ] **T5 [backend]: Veckointervall och URL-tillstånd**
  - Gör: `WeekRange`, `makeWeekRange`, `parseWeekRange` ("8", "8-9", "51-2"), `formatWeekRange`, `weeksInRange`, `defaultWeek`, `parseHomeQuery` och `parseResortQuery`.
  - Klart när: tester visar att v.51–2 ger [51, 52, 1, 2], att ogiltiga värden faller tillbaka på standard, att `jamfor` med sig själv eller okänt id ger null, och att `defaultWeek` ger nästa vecka under säsong och 8 annars. (AC L1:7)

- [ ] **T6 [backend]: Puderdagsalgoritm**
  - Gör: `HourlySnowfall`, `dailySnow`, `isPowderDay` och `weeklyAggregates` enligt design §4, plus testhjälpen `hourly(...)`. Lokal tid räknas via `Intl`.
  - Klart när: tester visar att 15 cm på ett dygn ger 1, att 8 + 8 cm över midnatt ger 1, att 3 cm × 7 dygn ger 0, att 30 cm på 36 h kan ge 2, att dygn med 23 och 25 timmar hanteras, att `null` ger ett ofullständigt dygn och en ofullständig vecka, och att v.53 slås ihop med 52 (`powderDays` ≤ 14). (AC L1:4)

- [ ] **T7 [backend]: Dataformat v1 och mått**
  - Gör: `WeeklyAggregateSchema`, `SeasonRowSchema`, `ResortWeeklyFileSchema` och `DatasetMetaSchema`, `toSeasonRow` och `expandRows`, samt måtten `recentSeasons`, `powderSafety`, `medianTotalCm`, `rankResorts`, `weeklyProfile` och `topWeeks`.
  - Klart när: tester visar att en ofullständig vecka ger nämnaren N−1, att intervall över årsskiftet fungerar, att lika ratio sorteras på median och sedan namn (sv), att en period längre än tillgänglig data ger "X av N" med faktiskt N, och att `toSeasonRow` och `expandRows` är varandras inverser. (AC L1:6, L1:7)

- [ ] **T8 [backend]: Open-Meteo-klient och validering**
  - Gör: skapa workspace `scripts/data` med `openMeteo.ts` (`buildUrl` med GMT, `timeformat=unixtime`, `elevation` och `models`, samt svarsschema) och `validate.ts` med strukturella och semantiska kontroller enligt design §5. Inga nätverksanrop i testerna.
  - Klart när: tester med fejkade svar visar att negativa värden, 0 cm hela säsongen, enbart `null` och ofullständig täckning avvisas, att över 30 cm/h ger en varning, och att URL:en innehåller rätt datum (måndag v.40 − 2 dagar till söndag v.17). (AC L1:9)

- [ ] **T9 [backend]: Hämtning med cache, budget och återupptagning**
  - Gör: `plan.ts`, `budget.ts` (glidande viktkonto, injicerad klocka), `cache.ts` (`<id>/<år>-<hash8>.json`, atomisk skrivning, `usage.json`), `fetchSeason` med backoff (429 med `Retry-After`, 5xx, dygnsgräns) och `cli.ts` med `--dry-run`, `--max-weight` och `--refetch`.
  - Klart när: tester visar att budgeten väntar när gränsen nås, att cachade nycklar inte hämtas igen och att ändrade parametrar ger ny hash. `npm run data:build -- --dry-run` skriver ut 800 jobb och cirka 12 200 i vikt. (AC L1:8)
  - Säkerhetsgranskning: ja

- [ ] **T10 [backend]: Aggregering, skrivning och kalibreringsrapport**
  - Gör: `aggregate.ts` (cache → core → `SeasonRow`), `write.ts` (deterministisk serialisering med en säsong per rad, skrivning via tmp-katalog, `generatedAt` bara vid ändring), `report.ts` (10/15/20/25 cm, `gridElevation`), `--report-only` och `dataset.test.ts` enligt design §5.
  - Klart när: tester visar att utdatan är stabil vid omkörning och att inget skrivs vid valideringsfel. `dataset.test.ts` hoppar över tyst bara om `data/` saknas helt. (AC L1:8, L1:9, L1:12)

- [ ] **T11 [backend]: Experiment med höjd och modell, lås modellen**
  - Gör: kör 3 orter (t.ex. Åre, St. Anton, Chamonix) × 1 säsong × `elevation` ∈ {nan, dal, mitt, topp} × modellkandidater. Jämför snöfall och puderdagar. Lås modellen i core och i `meta.json`, och skriv ADR 0002 (Open-Meteo-hämtning: modell, UTC, ett anrop per ort × säsong, viktbudget).
  - Klart när: ADR 0002 finns med resultatet och modellen är låst. (AC L1:10)
  - Interaktiv: ja

- [ ] **T12 [devops]: Full datahämtning och kalibrering**
  - Gör: kör `npm run data:build` tills alla 40 × 20 säsonger finns. Det tar cirka 2 dygn på grund av kvoten. Granska kalibreringsrapporten tillsammans med användaren och bekräfta eller justera `POWDER_THRESHOLD_CM`. Committa `data/`.
  - Klart när: `data/` innehåller 40 filer och `meta.json`, `npm run check` (inklusive `dataset.test.ts`) är grönt, och gränsbeslutet står i `progress.md`. (AC L1:8, L1:11)
  - Interaktiv: ja

## Leverans 2: webb

- [ ] **T13 [ui]: Visuell identitet och designtokens**
  - Gör: `ui-designer` tar fram 2–3 riktningar som skisser (färg, typografi, startsidans lista, ortsidans diagram, mobil). När användaren valt en skrivs designtokens som CSS-variabler, och typsnitt och ikoner väljs, allt från egen server.
  - Klart när: användaren har godkänt en riktning och tokens finns i `apps/web`. (AC L2:1)
  - Interaktiv: ja

- [ ] **T14 [frontend]: Webbskelett med förrendering**
  - Gör: `apps/web` med React Router v7 framework-läge (`ssr: false`, `prerender`), rotlayout med sidfot och källhänvisning, `app/lib/dataset.ts` (statisk import av `data/`), 404-route och en tom startsida som renderar ortnamn från datan.
  - Klart när: `npm run build` ger förrenderad `index.html` som innehåller ortnamn, ett test renderar layouten, och zod ingår inte i klientbunten. (AC L2:7)

- [ ] **T15 [frontend]: Startsida, vecka → orter**
  - Gör: veckointervallväljare, filter för land och period, URL-tillstånd via `parseHomeQuery`, rankad lista med "X av N år", stapel och median-cm, länkar med `?v=`, och kortlayout på mobil. Rankingen visar en platshållare tills sidan är hydrerad.
  - Klart när: RTL-tester visar att `?v=9&land=AT` ger bara österrikiska orter i rätt ordning, och att samma URL återskapar samma vy. (AC L2:2, L2:3)

- [ ] **T16 [frontend]: Favoriter**
  - Gör: `useFavorites` med `useSyncExternalStore` (`getServerSnapshot = []`, okända id ignoreras), stjärnknapp på listan och ortsidan, filtret "Bara mina favoriter" (`fav=1`) och tomt läge med uppmaning.
  - Klart när: tester visar att favoriter sparas i localStorage, att filtret visar bara favoriter, och att tomt läge visas utan favoriter. (AC L2:4)

- [ ] **T17 [frontend]: Ortsida med fakta, topp 3 och tabell**
  - Gör: `/skidort/:id` med ortfakta (land, region, höjder, mäthöjd), topp 3-veckor, periodväljare och en tabell med pudersäkerhet och median per vecka. Markerad vecka från `?v=`. Okänt id ger 404.
  - Klart när: RTL-tester visar fakta, topp 3 och tabell, att `?v=8` markerar v.8, och att okänt id ger 404. (AC L2:5, L2:7)

- [ ] **T18 [ui]: Diagram och jämförelse**
  - Gör: SVG-diagram för pudersäkerhet per vecka v.40–17 med tooltip för median, markerad vecka och en andra serie via `?jamfor=`, plus en väljare för jämförelseort. Diagrammet döljs för skärmläsare och tabellen från T17 är alternativet.
  - Klart när: tester visar att `?jamfor=chamonix` ger två serier, att `jamfor` med samma ort ignoreras, och att diagrammet går att använda med tangentbord. (AC L2:6)

- [ ] **T19 [frontend]: Om-sidan**
  - Gör: `/om` med text om puderdag, pudersäkerhet, mäthöjd, v.53, modellens begränsningar (enligt resultatet i T11), Open-Meteo CC BY 4.0 med licenslänk och "bearbetad", samt Copernicus-raden.
  - Klart när: ett test kontrollerar att sidan innehåller gränsvärdet (från `POWDER_THRESHOLD_CM`), länken till Open-Meteo och licenslänken. (AC L2:8)

## Leverans 3: SEO och tillgänglighet

- [ ] **T20 [frontend]: Metadata, JSON-LD och sitemap**
  - Gör: `meta` per route med unik titel och beskrivning per ort, JSON-LD `SkiResort` på ortsidor, `sitemap.xml` som förrenderad resource route från ortlistan, `robots.txt` och OG-bild.
  - Klart när: ett byggtest visar 42 förrenderade sidor med unika `<title>`, JSON-LD på ortsidorna, och 42 URL:er i sitemap. (AC L3:1, L3:2)

- [ ] **T21 [devops]: Kontroll av tillgänglighet och externa anrop**
  - Gör: lägg till Playwright med `@axe-core/playwright` (nya paket kräver godkännande) och `npm run e2e`. Tester för tangentbordsflödet på start- och ortsida, för 360 px utan horisontell scroll, och för att inga anrop görs till andra domäner. Aktivera e2e-jobbet i CI.
  - Klart när: `npm run e2e` är grönt lokalt och i CI. (AC L3:3, L3:4, L3:5)

## Leverans 4: driftsättning och städning

- [ ] **T22 [devops]: Hosting och driftsättning**
  - Gör: välj Cloudflare Pages eller Netlify tillsammans med användaren, konfigurera bygge, 404-fallback och domänen `pudersakert.se`, och lägg till en schemalagd påminnelse eller Action för den årliga datauppdateringen.
  - Klart när: sajten är nåbar på domänen och 404 fungerar för okänd URL. (AC L4:1)
  - Interaktiv: ja

- [ ] **T23 [devops]: Ta bort gamla appen och uppdatera dokumentationen**
  - Gör: ta bort `backend/` och `frontend/`, ta bort undantagen för dem från T2, och skriv om `CLAUDE.md` (avvikelser, domänbegrepp, kommandon) och `README.md` för den nya strukturen.
  - Klart när: `npm run check` och `npm run build` är gröna, och `CLAUDE.md` hänvisar till ADR 0001 och 0002. (AC L4:2)
