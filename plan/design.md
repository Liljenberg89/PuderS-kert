# Designförslag: PuderSäkert v2

Status: förslag från `architect`, inarbetat i `plan/prd.md` · Datum: 2026-12-03

Kompletterar `plan/prd.md`. Vid konflikt gäller PRD:n.

## 1. Repostruktur

```
package.json            workspaces: ["apps/web", "packages/core", "scripts/data"]
apps/web/               @pudersakert/web
packages/core/          @pudersakert/core
scripts/data/           @pudersakert/data-scripts
data/                   genererad, committad (ingen workspace)
  meta.json
  weekly/<resortId>.json
.cache/open-meteo/      gitignored
```

| Paket                       | Beroenden                                                                                                                    | Not                                                                                                                                                                                                                                                                                     |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `@pudersakert/core`         | `zod`                                                                                                                        | Inget byggsteg. `exports`: `"."` → `./src/index.ts` (utan zod: typer, konstanter, funktioner, ortlistan), `"./schemas"` → `./src/schemas.ts` (zod). Webben importerar bara `"."`, så zod hamnar inte i klientbunten. Typerna kommer från `z.infer` och re-exporteras som `export type`. |
| `@pudersakert/data-scripts` | `@pudersakert/core`, `zod`; dev: `tsx`                                                                                       | Inbyggd `fetch` och `node:util parseArgs`.                                                                                                                                                                                                                                              |
| `@pudersakert/web`          | `react`, `react-dom`, `react-router` (+ `@react-router/node` om det krävs med `ssr:false`); dev: `@react-router/dev`, `vite` | Diagrammet byggs som egen SVG, utan recharts. Det slutliga valet görs med `ui-designer`.                                                                                                                                                                                                |
| rot (dev)                   | `typescript`, `vitest`, `eslint` + `typescript-eslint`, `prettier`, `@testing-library/react`, `jsdom`                        | En flat ESLint-config. Vitest med `test.projects`.                                                                                                                                                                                                                                      |

| Rot-skript     | Innehåll                                                     |
| -------------- | ------------------------------------------------------------ |
| `dev`          | `npm run dev -w @pudersakert/web`                            |
| `build`        | `npm run build -w @pudersakert/web`                          |
| `typecheck`    | `npm run typecheck --workspaces --if-present`                |
| `lint`         | `eslint .`                                                   |
| `test`         | `vitest run`                                                 |
| `format:check` | `prettier --check .` (`data/` ligger i `.prettierignore`)    |
| `check`        | `check:unicode && format:check && typecheck && lint && test` |
| `data:build`   | `npm run build -w @pudersakert/data-scripts --`              |

**Webben läser `data/` med statisk import vid bygget** via `import.meta.glob(".../data/weekly/*.json", { eager: true, import: "default" })` plus `meta.json`, i `apps/web/app/lib/dataset.ts`. Startsidan och jämförelsen behöver all data. Med statisk import blir det en enda hashad chunk som cachas, och prerender och klient läser samma data synkront. Kostnaden är cirka 50–70 kB gzip.

Bortvalt: fetch av statiska filer, som ger laddningstillstånd och problem vid hydrering, och prerender-loaders, som skulle lägga in ~280 kB data i varje sida.

## 2. Dataformat v1

`data/weekly/<id>.json`: en fil per ort, i kolumnformat, med en säsong per rad.

```json
{
  "formatVersion": 1,
  "resortId": "are",
  "measuredAt": { "lat": 63.3998, "lon": 13.0803, "elevation": 900, "gridElevation": 874, "timeZone": "Europe/Stockholm" },
  "weeks": [40,41,42,43,44,45,46,47,48,49,50,51,52,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17],
  "seasons": [
    {"season":"2006/07","powderDays":[0,0,1,…],"max24hCm":[2,5,16,…],"totalCm":[3,9,30,…],"incompleteWeeks":[]}
  ]
}
```

`data/meta.json`:

```json
{
  "formatVersion": 1,
  "generatedAt": "2026-12-05T10:12:00Z",
  "powderThresholdCm": 15,
  "seasons": ["2006/07", "…", "2025/26"],
  "source": {
    "provider": "Open-Meteo",
    "endpoint": "https://archive-api.open-meteo.com/v1/archive",
    "model": "<låses efter experiment>",
    "variable": "snowfall",
    "unit": "cm",
    "license": "CC BY 4.0",
    "attributionUrl": "https://open-meteo.com/"
  },
  "elevationRule": "round((baseElevation + topElevation) / 2)"
}
```

- Värden i cm sparas som heltal. `powderDays` räknas på orundade värden.
- Skrivaren serialiserar själv med en säsong per rad, för att få små diffar i git. Därför undantas `data/` från prettier.
- `incompleteWeeks` ersätter en `complete`-flagga per cell. Veckor i listan används aldrig av core.
- `measuredAt` gör att ett test kan upptäcka inaktuell data när ortfilen ändras.
- `generatedAt` uppdateras bara när ett aggregat faktiskt ändras.
- `formatVersion` valideras som `z.literal(1)`. Formatbyte innebär att versionen höjs och att läsare och skrivare ändras i samma commit.

## 3. Publikt API för `packages/core`

### Konstanter och typer (huvudingången, utan zod)

```ts
export const DATA_FORMAT_VERSION = 1;
export const POWDER_THRESHOLD_CM = 15;
export const SEASON_WEEKS = [40,…,52,1,…,17] as const;   // 30 veckor
export type SeasonWeek = (typeof SEASON_WEEKS)[number];
export const SEASON_COUNTS = [5, 10, 20] as const;
export type SeasonCount = (typeof SEASON_COUNTS)[number];
export const DEFAULT_SEASON_COUNT: SeasonCount = 10;
export const FALLBACK_WEEK: SeasonWeek = 8;
export const COUNTRIES = ["SE","NO","AT","FR","CH","IT"] as const;
export type Country = (typeof COUNTRIES)[number];
export const TIME_ZONE_BY_COUNTRY: Record<Country, string>;
export type IsoDate = string;          // "YYYY-MM-DD", lokalt kalenderdatum
export type SeasonStartYear = number;  // 2024 = "2024/25"
export interface WeekRange { readonly start: SeasonWeek; readonly end: SeasonWeek } // skapas bara via parse/make
export type { Resort, WeeklyAggregate, ResortWeeklyFile, SeasonRow, DatasetMeta } from "./schemas";
export const resorts: readonly Resort[];
```

### Scheman (`@pudersakert/core/schemas`)

`ResortSchema` (id-slug, `topElevation > baseElevation`), `ResortListSchema` (unika id), `SeasonLabelSchema`, `SeasonWeekSchema`, `WeeklyAggregateSchema` (`powderDays` 0–14, eftersom v.52 kan innehålla v.53), `SeasonRowSchema` (arrayer med längd 30), `ResortWeeklyFileSchema`, `DatasetMetaSchema`.

### Funktioner

Alla är rena. "I dag" och tidszon skickas in som argument.

```ts
// Ort
measurementElevation(r: Resort): number
timeZoneOf(r: Resort): string
getResort(id: string): Resort | undefined
// Säsong och vecka
isoWeekOf(date: IsoDate): { isoYear: number; week: number }
seasonOf(date: IsoDate): { startYear: SeasonStartYear; week: SeasonWeek } | null   // 53→52, v.18–39 → null
seasonLabel(y): string;  parseSeasonLabel(s): SeasonStartYear | null
seasonDateRange(y): { first: IsoDate; last: IsoDate }      // måndag v.40 … söndag v.17
lastCompletedSeason(today: IsoDate): SeasonStartYear       // avslutad när today ≥ söndag v.17 + 7 dagar
seasonWeekIndex(w): number;  weeksInRange(r): SeasonWeek[]
makeWeekRange(start, end): WeekRange | null;  parseWeekRange(param): WeekRange | null   // "8", "8-9", "51-2"
formatWeekRange(r): string;  defaultWeek(today): SeasonWeek
// Puderdagar (används bara av skriptet)
interface HourlySnowfall { firstHourEndUtc: number; values: readonly (number | null)[] }   // unix-sekunder, steg 3600
interface DailySnow { date: IsoDate; max24hCm: number | null; totalCm: number; complete: boolean }
dailySnow(s, timeZone): DailySnow[]
isPowderDay(d, thresholdCm): boolean
weeklyAggregates(s, timeZone, y, thresholdCm = POWDER_THRESHOLD_CM): WeeklyAggregate[]   // 30 rader
toSeasonRow(rows): SeasonRow;  expandRows(f): WeeklyAggregate[]
// Mått
interface Safety { hits: number; seasons: number; ratio: number | null }
recentSeasons(f, n): SeasonRow[]
powderSafety(f, r: WeekRange, n): Safety
medianTotalCm(f, r, n): number | null
rankResorts(items: { resort; data }[], r, n): RankedResort[]  // ratio ↓ (null sist), medianCm ↓, Intl.Collator("sv")
weeklyProfile(f, n): WeekProfile[];  topWeeks(p, count = 3): WeekProfile[]
// URL-tillstånd
parseHomeQuery(q, today, knownIds): { range; country | null; seasons; favoritesOnly }
parseResortQuery(q, selfId, knownIds): { highlight: WeekRange | null; compareId: string | null; seasons }
```

Testas med tabelldrivna Vitest-tester per modul och en hjälpfunktion `hourly("2025-01-10T00:00", tz, [values])`. Testerna täcker PRD:ns kantfall och dessutom sommartidsbyten (dygn med 23 och 25 timmar), `null` i fönster, återblick från v.40-måndagen, v.53, lika ratio och period längre än tillgänglig data.

## 4. Puderdagsalgoritmen

Värdet med tidsstämpel `t` är snöfallet under `(t−1h, t]`. Ett fönster som slutar vid `t` består av de 24 timslotten fram till `t`. Fönstret hör till dygnet `D = localDate(t − 1h)` och räknas bara för `D` om minst hälften av fönstrets snö föll under `D` (tillagt i T6 mot dubbelräkning). Seriens första och sista dygn är alltid ofullständiga.

```
dailySnow(series, tz):
  för varje timme i:
    t = firstHourEndUtc + 3600*i;  D = localDate(t - 3600, tz)
    day[D].slots++;  v[i] == null ? nullSeen : total += v[i]
    om i >= 23:
      w = v[i-23..i];  w har null ? nullSeen : day.max = max(day.max, round2(sum(w)))
    annars nullSeen                                    // för lite återblick
  complete(D) = !nullSeen && slots == förväntade timmar (23/24/25)

weeklyAggregates(series, tz, y, threshold):
  för varje lokalt datum D i seasonDateRange(y) där seasonOf(D).startYear == y:
    w = seasonOf(D).week                               // 53 redan → 52
    powderDays[w] += (max ≥ threshold);  max24h[w] = max(…);  total[w] += total;  complete[w] &&= complete
```

## 5. Dataskriptet

Moduler: `cli.ts`, `plan.ts` (ren), `openMeteo.ts` (`buildUrl` ren + `fetchSeason` + svarsschema), `budget.ts` (ren, injicerad klocka), `cache.ts`, `validate.ts` (ren), `aggregate.ts`, `report.ts`, `write.ts` (deterministisk utdata), `dataset.test.ts`. Testet kontrollerar att alla filer validerar, att det finns exakt en fil per ort, att `measuredAt` matchar ortfilen och att gränsen i `meta.json` är `POWDER_THRESHOLD_CM`.

Flaggor: `--dry-run`, `--max-weight=9000`, `--report-only`, `--refetch=<id>[:<startYear>]`.

Cache:

```
.cache/open-meteo/v1/<resortId>/<startYear>-<hash8>.json   { params, fetchedAt, response }
.cache/open-meteo/v1/usage.json                            [{ at, weight }] för de senaste 24 h
```

- `hash8` är en hash av alla anropsparametrar. Ändrade koordinater, höjd eller modell ger därför automatiskt ny hämtning.
- Skrivningen är atomisk (tmp-fil + `rename`).

Återupptagning: bara saknade nycklar hämtas.

Tempo: ett glidande viktkonto från `usage.json` håller anropen under 90 % av gränserna 600/min, 5 000/h och `--max-weight`/dygn. Minst 1 s mellan anrop.

Backoff:

- **429:** `Retry-After` om den finns, annars 30 s × 2ⁿ, högst 6 försök.
- **Dygnsgräns nådd:** skriptet avslutar med "X av 800 hämtade, kör igen i morgon".
- **5xx:** samma backoff som vid 429.
- **Andra 4xx:** avbryt med rapport.

Validering:

- **Struktur:** zod, `utc_offset_seconds === 0`, enheten `cm`, sammanhängande `time`.
- **Semantik:** negativa värden, 0 cm hela säsongen, bara `null`, eller en serie som inte täcker säsongen ger exit 1 och inget skrivs. Över 30 cm/h ger en varning.
- **Skrivning:** sker först när alla 40 × 20 är godkända, via en tmp-katalog som ersätter `data/weekly/`.

Kalibreringsrapporten visar per ort, för gränserna 10/15/20/25 cm:

- median antal puderdagar per säsong
- andel veckor med ≥ 1 puderdag
- andel säsonger med ≥ 1 puderdag i v.8

Den visar också `gridElevation` mot begärd höjd. Rapporten skrivs till stdout och `.cache/reports/`.

Årlig uppdatering: målsäsongerna är `lastCompletedSeason(today) − 19 … lastCompletedSeason(today)`. Den 2026-12-03 blir det 2006/07–2025/26. Nästa år hämtas bara den nya säsongen: 40 anrop, cirka 620 viktade.

## 6. Open-Meteo, verifierat

- **Snöfall per timme:** `hourly=snowfall` finns och anger snöfallet under föregående timme i cm.
- **`elevation`:** väljer rutnätscell och statistisk nedskalning. Det framgår inte om `snowfall` påverkas. `elevation=nan` stänger av nedskalningen. Avgörs med **experiment**: 3 orter × 1 säsong × {nan, dal, mitt, topp}, cirka 190 viktade anrop.
- **Gränser per IP:** 600/min, 5 000/h, 10 000/dygn och 300 000/månad. Fler än 10 variabler eller mer än 2 veckor per plats ger flera anrop, och golvet är 14 dagar.
- **Uppskattning:** vikt ≈ max(1, variabler × modeller / 10) × max(1, dagar / 14). En säsong är cirka 212 dagar, alltså cirka 15 viktade anrop. Totalt blir det **cirka 12 200 viktade anrop över 800 HTTP-anrop**. Timgränsen binder också, så en full hämtning tar cirka 2,5 h körtid fördelad på 2 dygn.
- **Uppdelning:** ett anrop per ort × säsong. `start_date` = måndag v.40 − 2 dagar, `end_date` = söndag v.17 (UTC).
- **`timezone`** ger en fast offset för hela anropet och ignorerar sommartid. Därför används GMT + `timeformat=unixtime`, och konvertering till lokal tid görs i core via `Intl` och `TIME_ZONE_BY_COUNTRY`.
- **Modellval:** "Best Match" blandar IFS HRES, ERA5 och ERA5-Land, vilket gör 20-årsserien ohomogen. Modellen **låses** (`era5_seamless` eller `era5`) efter experimentet och anges i `meta.json`. ERA5 har ~25 km rutnät och ERA5-Land ~9 km.
- **Licens:** CC BY 4.0. Kräver länk till Open-Meteo där datan visas, länk till licensen och en uppgift om att datan har bearbetats. Lägg också till raden "Innehåller modifierad Copernicus Climate Change Service-information". Gratis-API:t är bara för icke-kommersiellt bruk.

## 7. Risker

- **Hydrering mot URL och "i dag":**
  - **Startsidan:** `/` förrenderas utan query. Intro och ortlänkar förrenderas, men rankinglistan visar en neutral platshållare tills sidan är hydrerad.
  - **Ortsidan:** förrenderas med standardperioden. `?v` och `?jamfor` tillämpas efter hydrering.
  - **Favoriter:** läses med `useSyncExternalStore` och `getServerSnapshot = []`.
- **404 med `ssr:false`** beror på hosten och avgörs i leverans 4.
- **Sitemap** kan prerenderas som resource route.
- **Inaktuell data** fångas av `dataset.test.ts` i `npm run check`.

Bortvalt: en enda datafil, objekt per rad, `timezone=auto`, recharts, byggsteg för core, zod-validering i webbläsaren.

## Källor

- [Open-Meteo Historical Weather API](https://open-meteo.com/en/docs/historical-weather-api)
- [Open-Meteo Pricing](https://open-meteo.com/en/pricing)
- [Open-Meteo Terms](https://open-meteo.com/en/terms)
- [Open-Meteo Licence](https://open-meteo.com/en/licence)
