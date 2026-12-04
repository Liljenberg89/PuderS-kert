# Framsteg

<!-- Agenten lägger till 1–3 rader per avklarad uppgift. Det här är minnet mellan loopvarven. -->

## T1: Spara gamla versionen som v1-legacy (2026-12-03)

- De pågående v1-ändringarna committades på `main` (d0bfb52) och taggades `v1-legacy` (annoterad tagg). `docs/remake-plan`, som innehåller claude-standard och planen, mergades in i `main` (66eeff3).
- Arbetet med v2 sker på `feat/v2-grund`. Varken `main` eller taggen är pushade.

## T2: Workspaces-skelett med verktyg (2026-12-03)

- Rot-`package.json` (`type: module`) med workspaces. Bara `packages/core` listas än. `apps/web` och `scripts/data` läggs till i workspaces när de skapas (T8, T14), eftersom npm inte vill ha sökvägar som inte finns.
- `typescript` är låst till `~6.0`, eftersom `typescript-eslint` 8.74 kräver TS < 6.1. Gamla `backend/` använder TS 7 men är utanför workspaces.
- Konfiguration: `tsconfig.base.json` (strict, `noUncheckedIndexedAccess`, Bundler-resolution, noEmit), flat `eslint.config.js`, Prettier med `endOfLine: auto` (git konverterar till CRLF på Windows), och `vitest.config.ts` med `projects: ["packages/*"]`. Paket under `scripts/` och `apps/` läggs till i `projects` när de skapas.
- `backend/`, `frontend/`, `data/`, `.cache/` och `.claude/` är undantagna från lint och format. CI kör `npm ci` + `npm run check` i roten.
- `npx --no <verktyg>` fungerar inte här: det skriver bara ut npm-versionen. Använd npm-skript eller `./node_modules/.bin/`.

## T3: Ortdata, 40 orter med schema (2026-12-03)

- `packages/core`: `schemas.ts` (`ResortSchema`, `ResortListSchema`, typen `Resort`), `resorts.ts` (40 orter), `resort.ts` (`measurementElevation`, `timeZoneOf`, `getResort`) och `COUNTRIES`/`TIME_ZONE_BY_COUNTRY` i `constants.ts`. Exporten `./schemas` är tillagd. zod 4 är beroende i core.
- Höjdregel: `baseElevation` = huvudbyns dalstation och `topElevation` = högsta liftstationen, i första hand enligt skiresort.info (uppslaget 2026-12-03). Fem värden är markerade `OSÄKER` i koden: Lech-Zürs, Chamonix, Val d'Isère, Canazei och La Thuile. Kontrollera dem gärna före T12, eftersom ändrad höjd ger ny hämtning.
- Koordinaterna för de 30 gamla orterna är behållna (Sälen och Vemdalen flyttade till Lindvallen och Vemdalsskalet). De 10 nya är satta till liftbasen i huvudbyn. ERA5:s rutnät (9–25 km) gör fel på någon kilometer obetydliga.
- En ESLint-regel stoppar import av `zod` och värde-import från `./schemas` i `packages/core/src` utanför `schemas.ts` och tester, så att huvudingången hålls fri från zod.

## T4: Säsong och vecka (2026-12-03)

- `season.ts` i core: `isoWeekOf`, `seasonOf` (v.53 → 52, v.18–39 → null), `seasonLabel`/`parseSeasonLabel`, `seasonDateRange`, `lastCompletedSeason` (söndag v.17 + 7 dagar), `seasonWeekIndex` och hjälpen `addDays`. All datumaritmetik sker i UTC på kalenderdatum (`IsoDate`), aldrig på tidpunkter.

## T5: Veckointervall och URL-tillstånd (2026-12-03)

- `weekRange.ts`: `WeekRange`, `makeWeekRange`, `parseWeekRange`, `formatWeekRange` (URL-form "8-9", inversen av parse), `weeksInRange`, `isSeasonWeek` och `defaultWeek` (datum + 7 dagar → vecka, annars v.8).
- `query.ts`: `parseHomeQuery` och `parseResortQuery`, plus `QUERY_KEYS` (`v`, `land`, `ar`, `fav`, `jamfor`).
- Avvikelse från design §3: `parseHomeQuery` tar inte `knownIds`, eftersom startsidan inte har någon ort-parameter. Formatering för visning ("v.8–9") görs i webben, inte i core.
- core har bara ES2023-lib (inga DOM-typer), så frågefunktionerna tar `QueryParams` (`{ get(name): string | null }`). Webbens `URLSearchParams` uppfyller gränssnittet direkt.

## T6: Puderdagsalgoritm (2026-12-03)

- `powder.ts` i core: `HourlySnowfall`, `dailySnow`, `isPowderDay` och `weeklyAggregates`, plus `POWDER_THRESHOLD_CM = 15` och `WeeklyAggregateSchema`/`SeasonLabelSchema`/`SeasonWeekSchema` i `schemas.ts`.
- **Ändring av definitionen:** ett 24-timmarsfönster räknas bara för dygnet det slutar om minst hälften av snön föll det dygnet. Utan regeln gav en dump puderdag både samma dag och nästa morgon, och en söndagsdump räknades också för nästa vecka. 8 + 8 cm över midnatt räknas fortfarande. PRD och design är uppdaterade.
- `max24hCm` per dygn och vecka följer samma regel, alltså största 24-timmarsfönstret som "ägs" av dygnet.
- Seriens första och sista lokala dygn är alltid ofullständiga. Skriptet hämtar 2 dagars marginal före v.40 och till söndag v.17 i UTC, så säsongens dygn påverkas inte.

## T7: Dataformat v1 och mått (2026-12-03)

- `schemas.ts`: `SeasonRowSchema`, `ResortWeeklyFileSchema` (formatVersion 1, veckor i säsongsordning, sorterade och unika säsonger) och `DatasetMetaSchema`. `DATA_FORMAT_VERSION = 1` finns i constants.
- `dataFormat.ts`: `toSeasonRow` (cm avrundas till heltal) och `expandRows`.
- `metrics.ts`: `recentSeasons`, `powderSafety`, `medianTotalCm`, `rankResorts`, `weeklyProfile` och `topWeeks`.
  - Ofullständiga veckor utesluter säsongen ur både täljare och nämnare för intervall som innehåller veckan. `ratio` är null när ingen säsong kan bedömas, och de orterna hamnar sist.
  - Sorteringen vid lika värden: median fallande, sedan namn med `Intl.Collator("sv")` för orter, och säsongsordning för veckor.
- Leverans 1:s rena logik är klar (T3–T7). Nästa är T8 (`scripts/data`), som kräver ny workspace och `tsx`.

## T8: Open-Meteo-klient och validering (2026-12-03)

- Ny workspace `scripts/data` (`@pudersakert/data-scripts`) med beroendena `@pudersakert/core` och `zod`, samt dev-beroendena `tsx` och `@types/node`. Den är tillagd i rotens workspaces och i Vitest `projects`.
- `openMeteo.ts`: `buildUrl` (GMT, unixtid, `elevation` som tal eller `"nan"`, `models`, start = måndag v.40 − 2 dagar, slut = söndag v.17), `OpenMeteoArchiveResponseSchema` (UTC, cm, lika långa och sammanhängande arrayer) och `toHourlySnowfall`.
- `validate.ts`: `validateSeason` med fel för täckning, bara null, negativa värden och 0 cm hela säsongen, samt varning vid > 30 cm/h. `testing.ts` har `fakeSeasonResponse` för tester.
- npm 11 blockerar esbuilds postinstall (`npm install-scripts ls`). tsx fungerar ändå via plattformspaketet, så skriptet är medvetet inte godkänt.
- Modellen är en parameter tills T11 låser den.

## T9: Hämtning med cache, budget och återupptagning (2026-12-03)

- `scripts/data/src`: `plan.ts` (`targetSeasons`, `estimateWeight`, `planJobs` ger 800 jobb och vikt 12 174), `budget.ts` (glidande viktkonto under 90 % av 600/min, 5 000/h och `--max-weight`/dygn, Infinity vid väntan över en timme), `cache.ts` (`<id>/<år>-<hash8>.json`, atomisk skrivning, `usage.json`, lås), `fetchSeason.ts` (backoff och `QuotaExceededError`), `runFetch.ts` (testbar körning) samt `config.ts` och `cli.ts`. Rotskriptet heter `npm run data:build` (`--dry-run`, `--max-weight`, `--refetch=<id>[:<år>]`).
- Modellen är preliminärt `era5_seamless` i `config.ts` och låses i T11. Byte av modell ger nya cachefiler, eftersom modellen ingår i hashen.
- Säkerhetsgranskning (`security`): inget kritiskt eller högt. Rättat: tak för Retry-After (stoppar i stället för att sova), timgränsen stoppar som dygnsgränsen, varje försök räknas i budgeten innan anropet, en trasig cachefil räknas som cachemiss, en oläslig `usage.json` avbryter i stället för att nollställa budgeten, framtida tidsstämplar rensas, nätverksfel försöks igen, API-text kortas och rensas från kontrolltecken innan den loggas, `redirect: "error"`, tak på 8 000 timmar i svaret, tmp-filer städas och ett lås hindrar samtidiga körningar.
- **Öppen fråga till T11/T12 (ADR 0002):** ska skriptet köras i GitHub Actions? I så fall krävs att cachen sparas (`actions/cache`), och gränsen per IP delas med andra på GitHubs runners. Förslag: kör den första hämtningen lokalt och kör bara den årliga uppdateringen (ca 620 i vikt) i CI.

## T10: Aggregering, skrivning och kalibreringsrapport (2026-12-04)

- `aggregate.ts` (cache → `weeklyAggregates` → `toSeasonRow`, mätpunkten tas från ortfilen och `gridElevation` från svaret), `write.ts` (`buildMeta`, deterministisk `serializeResortFile` med en säsong per rad, `writeDataset` byter `data/weekly/` via tmp-katalog och skriver ingenting alls, och behåller därmed `generatedAt`, när innehållet är oförändrat), `build.ts` (validerar alla orter × säsonger och skriver inget vid minsta fel eller saknad säsong) och `report.ts` (10/15/20/25 cm: median puderdagar per säsong, andel veckor med puderdag, andel säsonger med puderdag i v.8, samt begärd höjd mot höjd i svaret).
- `npm run data:build` bygger `data/` och skriver rapporten till `.cache/reports/` när hämtningen är klar. `--report-only` gör bara rapporten från cachen.
- `dataset.test.ts` hoppar över tyst bara om `data/` saknas helt.
- Tillägg till T9 enligt design §5: minst 1 s mellan anrop (`MIN_INTERVAL_MS`).

## T11: Experiment med höjd och modell (2026-12-04)

- Körde `npm run data:experiment` (Åre, St. Anton, Chamonix × 2023/24 × {nan, dal, mitt, topp} × {era5, era5_land, era5_seamless}, 36 anrop med cirka 550 i vikt). Resultaten finns i ADR 0002.
- Modellen är låst till `era5_seamless` (`OPEN_METEO_MODEL` har flyttat från `scripts/data/src/config.ts` till core). Mäthöjden förblir mitthöjd. `era5_land` saknar snöfall.
- Insikter: höjden minskar bara snöfallet under cellhöjden. ERA5 jämnar ut dumpar, och Åre fick 0 puderdagar vid 15 cm hela säsongen 2023/24. Gränsen kalibreras därför i T12.
- `gridElevation` blir lika med begärd höjd (Open-Meteo ekar den). Det är dokumenterat som en begränsning i ADR 0002.
- Experimentets svar för mitthöjd och `era5_seamless` ligger i cachen och återanvänds i T12.

## T14: Webbskelett med förrendering (2026-12-04)

- **Nya npm-paket** (användaren har godkänt paket för webben från T14 och framåt):
  - `apps/web`: `react` 19.3, `react-dom` 19.3, `react-router` 8.5, `@fontsource-variable/fraunces` 5.3, `@fontsource-variable/ibm-plex-sans` 5.3, `lucide-react` 1.87.
  - Dev i `apps/web`: `@react-router/dev` 8.5, `vite` 8.4, `@types/react`, `@types/react-dom`.
  - Dev i roten: `@testing-library/react` 16.3, `@testing-library/user-event` 14.6, `@testing-library/jest-dom` 8.0, `jsdom` 31.
- React Router finns nu i v8 (designen sa v7). Framework-läget med `ssr: false` och `prerender` fungerar likadant.
- `apps/web` är en ny workspace med rotskripten `dev` och `build`. Den har:
  - rotlayout med sidhuvud ("almanackslinjen") och sidfot med källhänvisning till Open-Meteo och CC BY 4.0
  - `app/lib/dataset.ts` med statisk `import.meta.glob` av `data/`
  - en 404-route (splat), som förrenderas till `/404`
  - en enkel startsida som listar ortnamnen.
- Ortnamnen kommer från ortlistan i core, eftersom `data/` inte finns än. T15 byter till rankingen.
- `npm run build` kör `scripts/verify-build.mjs`. Det kontrollerar att `/` och `/404` är förrenderade med innehåll och att zod inte finns i klientbunten.
- ESLint förbjuder `zod` och `@pudersakert/core/schemas` (utom typer) i `apps/web/app`.
- Vitest-projektet `web` kör med jsdom och har en egen `vitest.config.ts`, så att React Router-pluginet inte laddas i testerna.

## T15: Startsida, vecka → orter (2026-12-04)

- `features/home`:
  - `HomePage` med filter (veckoväljare från/till, landchip, periodchip), en rankad `<ol>` med årsstapel, "X av N år" och median, samt länkar till `/skidort/:id?v=…`.
  - `useHomeQuery` skriver valen till URL:en (`replace`, behåller scrollen). Standardvärden utelämnas, utom `v`.
- Gemensamt i `app/`:
  - komponenter: `ChipGroup` (riktiga radioknappar), `SeasonBar`, `ResortDirectory` (alla orter per land, förrenderas för SEO och används också av 404)
  - `lib/format.ts` (veckor, "X av N år", cm, `safetyStep`), `lib/useHydrated.ts`, `lib/today.ts`.
- Filter och ranking beror på URL:en och dagens datum. Därför visas de först efter hydreringen, och före den visas en platshållare utan animation (`aria-busy`). Det förrenderade `/` innehåller rubrik och ortkatalog.
- Mobil: korten blir rader från 48rem. Hela raden är klickbar via länkens `::after`.
- Favoritfiltret (`fav=1`) tolkas redan av `parseHomeQuery`. UI:t kommer i T16.
- Inte kontrollerat visuellt i webbläsare än, eftersom `data/` saknas tills T12 är klar. Det görs med Playwright i T21.

## T16: Favoriter (2026-12-04)

- `lib/favorites.ts`: `useFavorites` bygger på `useSyncExternalStore`, med `getServerSnapshot = []` och en stabil snapshot per råsträng.
  - Lyssnar på `storage`-händelser, så att flera flikar hålls i synk.
  - Okända id och trasig JSON ignoreras tyst. Är localStorage avstängt blir listan tom.
  - Nyckeln är `pudersakert:favoriter`.
- `FavoriteButton`: en `<button aria-pressed>` med Star-ikonen, ovanpå radlänken (`z-index`). Ortsidan får samma knapp i T17.
- Startsidan:
  - kryssrutan "Bara mina favoriter" (`fav=1`)
  - tomt läge med två varianter: "inga favoriter alls" och "inga favoriter i valt land"
  - fokus flyttas till tomt läge bara när användaren själv bockat i filtret.

## T17: Ortsida med fakta, topp 3 och tabell (2026-12-04)

- `/skidort/:id` (`routes/resort.tsx`). Okänt id renderar 404-sidan. Alla 40 ortsidor förrenderas (`prerender` i `react-router.config.ts`).
- `features/resort`:
  - `ResortPage`: tillbakalänk med vald vecka, rubrik, `FavoriteButton` med synlig text, fakta i en `<dl>` med svensk tusentalsavgränsare, periodchip, topp 3-kort med "Din vecka" och `WeekTable`.
  - `WeekTable` stöder redan två serier inför T18, med `colgroup`-rubriker och kort form "9/10" under 40rem. Den långa formen finns kvar för skärmläsare.
- `useResortQuery` använder standardvärden före hydreringen, så att det förrenderade innehållet (10 säsonger, ingen markering) är sökbart och matchar vid hydreringen. Därefter läses `?v=`, `?ar=` och `?jamfor=`.
- `verify-build.mjs` kontrollerar också `/skidort/are`.

## T18: Diagram och jämförelse (2026-12-04)

- `WeekChart` består av två lager:
  - SVG (`ChartSvg`, `preserveAspectRatio="none"`, `vector-effect: non-scaling-stroke`) för staplar i fem färgsteg, 0 % som baslinje, streckad kontur för saknad data, markerat band, nyårslinje och jämförelselinjen med halo. Linjen bryts vid saknad data.
  - HTML ovanpå för etiketter, romber, träffytor och tooltip, så att text och romber inte förvrängs när bredden ändras.
- Tillgänglighet:
  - SVG:n är `aria-hidden` och innehåller inga fokuserbara element.
  - Diagrammet ligger i en fokuserbar `role="group"`, där pilar, Home och End byter vecka och Esc stänger.
  - Tooltipen ligger i en `aria-live="polite"`-region. Startläget är den markerade veckan.
- Axlar:
  - X-etiketter visas för var fjärde vecka, varannan från 48rem och alla från 80rem. Den markerade veckan har alltid fet etikett och ▲.
  - Y-axeln visar 0/50/100 %, och 0/25/50/75/100 % från 48rem.
- `CompareSelect` ("Jämför med") har orter grupperade per land, utan den egna orten. `?jamfor=` med samma eller okänd ort ignoreras redan av `parseResortQuery`. Tabellen visar båda serierna.
- Ingen övergång på stapelhöjden vid periodbyte (designen föreslog `scaleY`). Det utelämnades för enkelhetens skull.
- `.select`-stilarna flyttade till `global.css`, eftersom de används på båda sidorna.

## T19: Om-sidan (2026-12-04)

- `/om` (`routes/about.tsx`) förklarar följande:
  - puderdag (med gränsen från `POWDER_THRESHOLD_CM`) och pudersäkerhet
  - säsong och v.53
  - mäthöjd, med St. Anton som exempel
  - modellens begränsningar enligt T11: ERA5-snöfall på 25–30 km, nedskalat med ~9 km, jämnar ut dumpar
  - källan: Open-Meteo med licenslänk CC BY 4.0 och "bearbetad", plus Copernicus-raden.
- Sidan förrenderas, och `verify-build.mjs` kontrollerar den.

## T20: Metadata, JSON-LD och sitemap (2026-12-04)

- `lib/seo.ts`:
  - `SITE_URL` (`https://pudersakert.se`) och `SITE_PATHS` (42 sidor), som används av både prerender och sitemap
  - `pageMeta` (titel, beskrivning, kanonisk länk, Open Graph, Twitter-kort)
  - `resortJsonLd` (schema.org `SkiResort` med adress, koordinater och topphöjd)
  - `sitemapXml`.
- `sitemap.xml` är en resursrutt som förrenderas till en statisk fil. 404-sidan har `noindex`.
- I `public/`:
  - `robots.txt` med sitemap-länk
  - `favicon.svg` (årsstaplar, följer mörkt läge)
  - `og.png` (1200 × 630), renderad från `scripts/og/og.html` med lokal Edge eller Chrome i headless-läge (`npm run og -w @pudersakert/web`). Inget nytt npm-paket.
- `verify-build.mjs` kontrollerar:
  - 42 förrenderade sidor med unika `<title>`
  - JSON-LD på alla ortsidor
  - 42 URL:er i sitemapen
  - att `robots.txt`, `og.png` och `favicon.svg` finns.

## T21: Kontroll av tillgänglighet och externa anrop (2026-12-04)

- **Nya npm-paket** (dev i `apps/web`): `@playwright/test` 1.65, `@axe-core/playwright` 4.14.
- `npm run e2e` kör Playwright mot det förrenderade bygget. Det serveras av `apps/web/scripts/serve.mjs`, en statisk server utan beroenden som ger 404-sidan med status 404 för okänd sökväg.
- Lokalt används installerad Edge (`channel: "msedge"`), så ingen webbläsare laddas ner. I CI installeras Chromium.
- Tester (12):
  - axe (WCAG 2.0/2.1/2.2 A och AA) i ljust och mörkt läge på start-, ort-, om- och 404-sidan
  - tangentbordsflödet: filter → första orten → stjärna → ortsida → diagram med pilar, med synlig fokus
  - ingen horisontell scroll vid 360 px på fyra sidor
  - inga anrop till andra domäner.
- **Bugg hittad och rättad:** diagrammet vid 360 px gav 100 px horisontell scroll. Veckoetiketterna satte en minsta bredd på grid-kolumnen, och det löstes med `minmax(0, 1fr)`.
- Körningen gjordes mot en **tillfällig lokal `data/`** med de 24 orter som var helt hämtade. Den committades inte. Hela sviten ska köras igen med fullständig data i T12.
- CI-jobbet `e2e` är aktiverat (`npm run build`, Playwright Chromium, `npm run e2e`). Det kräver att `data/` är committad och är inte verifierat i CI, eftersom inget har pushats.
- Kvar att finslipa: tabellen med jämförelse är bredare än skärmen vid 360 px. Den ligger i en scrollbar region, så sidan scrollar inte, men den kan göras smalare.

## T23: Ta bort gamla appen och uppdatera dokumentationen (2026-12-04)

- `backend/` och `frontend/` är borttagna ur git. De finns kvar i taggen `v1-legacy`. Lokalt ligger deras `node_modules` kvar som ignorerade kataloger och kan tas bort för hand.
- Undantagen för v1 är borta ur `eslint.config.js` och `.prettierignore`.
- `CLAUDE.md` är omskriven:
  - avvikelser med hänvisning till ADR 0001 och 0002
  - domänbegrepp, agenter, kommandon och lärdomar.
- `README.md` är omskriven för v2.
- T22 (hosting och domän) är **inte gjord**. Den kräver användarens val av värd och tillgång till domänen.

## T13: Visuell identitet (notering i efterhand, 2026-12-04)

- T13 committades i `237dded` men bockades inte av. Det är rättat nu.
- **Avvikelse från T13 och AC L2:1:** användaren gav uttryckligen fria händer: "låt ui-designer välja den riktning den tror mest på och bygg den direkt, utan mitt godkännande av skisser". Inga alternativa skisser togs fram. `ui-designer` valde riktningen "Snöalmanacka" (`plan/visual-identity.md`) och den byggdes direkt.
- **Godkännandet sker i efterhand:** användaren granskar sajten via förhandsvisningen. AC L2:1 räknas som uppfyllt först när användaren har godkänt den.

## Granskningar före PR #1 (2026-12-04)

- **`security`, nya beroenden och webben:**
  - Inget blockerande. `npm audit` ger 0 sårbarheter.
  - Rättat: e2e-servern tål trasig URL-kodning (`ce72b43`).
  - Kvar till T22: CSP och säkerhetsheaders hos värden, och att låsa actions på commit-SHA.
- **`reviewer`, hela branchen:**
  - Domänlogiken i core är verifierad utan fel.
  - Rättat:
    - `writeDataset` återställer gamla `weekly/` och `meta.json` om bytet misslyckas, och lämnar inga tmp-filer. Det finns ett nytt test som injicerar EPERM.
    - Radslut: `.gitattributes` med `data/** eol=lf`, och läsningen normaliserar CRLF. Därför ger en utcheckning på Windows ingen falsk ändring av `generatedAt`.
    - E2e kör på en egen port (4174) utan att återanvända en befintlig server. **Resultatet i T21 måste därför köras om** med full data.
    - Test som låser att en riktig säsong inte ger några ofullständiga veckor (v.17 i sommartid).
    - PRD:n anger nu React Router v8 och ERA5 på 25–30 km.
  - **Görs i T12:** `verify-build` ska kräva `meta.json` och en datafil per ort. Det läggs in när `data/` är committad, så att bygget inte kan publicera en tom sajt.
  - Förslag som inte är åtgärdade:
    - Länken "Alla orter" behåller inte land, period och favoriter.
    - Texten "≥ 10/15 cm på ett dygn" kan hänvisa till /om.
    - En ort med få bedömbara säsonger kan rankas högt.
    - Kanonisk URL med eller utan avslutande `/` bestäms i T22.
- **`ui-designer`, designgranskning:** klar, se nästa avsnitt.

## Designgranskning med `ui-designer` (2026-12-04)

- **Startsidan:**
  - Synlig ingress (`HomeHero`) med H1, kort text, teckenförklaring för "8 av 10 år" och en plansch med foto i almanacksstil (tvåfärgstonat via CSS).
  - Taglinen i sidhuvudet döljs på startsidan.
- **Foto:** Victoire Joncheray, La Clusaz, Unsplash License (kräver ingen kreditering men krediteras ändå).
  - Självhostad: `apps/web/public/images/nysno-la-clusaz.webp` (125 kB).
  - Källan står i `apps/web/public/IMAGE-CREDITS.md`.
- **Ortsidan:** kompaktare ortfakta och topp 3-kort på mobil, och jämförelsetabellen ryms vid 360 px.
- **Diagrammet:**
  - Tooltipen hamnade under diagrammet på desktop. Rättat med `grid-area`.
  - På mobil ligger avläsningen under axeln med reserverad höjd.
  - Etiketten "nyår" finns nu.
- **Test:** `root.test.tsx` "visar ortnamnen" är avgränsat till ortkatalogen. Med data står orten också i rankingen, så testet hade fallit i T12.
- **För användaren att ta ställning till:**
  1. På mobil hamnar rankingen under första skärmen (ingressen och planschen tar cirka 600 px).
  2. Tooltipen på desktop ligger över de översta staplarna.
  3. Luckan mellan ortnamn och stapel vid 1280 px.
  4. Det tomma läget "Ingen data …" är bara löptext.
  5. Pröva touch och tangentbord i en riktig webbläsare.
