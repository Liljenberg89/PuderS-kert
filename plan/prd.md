# PuderSäkert v2: remake

Status: utkast · Datum: 2026-12-03 · Teknisk design: `plan/design.md`

## Problem

Svenska skidåkare som planerar en resa veckor eller månader i förväg vill veta vilken vecka, och vilken ort, som ger bäst chans på puder. Ofta är veckan redan given (sportlov, påsk, ledighet) och frågan blir vilken ort som är säkrast just då. Dagens version svarar bara utifrån orten. Den mäter dessutom snitt-cm, som skevas av enstaka extremår och inte går att jämföra mellan orter. Historiken hämtas live från Open-Meteo vid varje anrop, trots att den bara ändras en gång per år, och därför behövs cache-värmare och retry vid 429.

## Mål

- Ranka orter för en vald vecka eller ett valt veckointervall efter **pudersäkerhet**: andel säsonger med minst en puderdag.
- Visa för varje ort vilka veckor under säsongen som är säkrast.
- Ingen server i drift: data räknas ut i förväg, och sajten är statisk och förrenderad.
- Alla 40 ortsidor och startsidan finns som förrenderad HTML med unik titel och beskrivning (SEO för t.ex. "bästa vecka Åre puder").
- Inga anrop till tredje part från webbläsaren.

## Utanför scope

- Prognoser och live-data. Kommer i v2 som en serverless-funktion.
- Orter utanför Norden och Alperna, t.ex. Japan (Niseko, Hakuba).
- Att välja mäthöjd (dal, mitt eller topp). v1 mäter bara på mellanhöjd.
- Snabbval för sportlov per län.
- Konton, inloggning och synk av favoriter mellan enheter.
- Kommersiell användning (annonser, affiliate, betalfunktioner). Open-Meteos gratis-API är bara för icke-kommersiellt bruk.
- Andra datakällor, t.ex. SMHI:s stationsdata eller Copernicus/ERA5 direkt.

## Användarberättelser

1. Som skidåkare med given vecka vill jag välja vecka (eller v.8–9) och se orterna rankade efter pudersäkerhet, så att jag kan välja ort.
2. Som skidåkare vill jag filtrera på land och period (5/10/20 säsonger), så att jag bara ser relevanta orter och kan välja mellan senare trend och stabila siffror.
3. Som skidåkare med favoritorter vill jag kunna visa bara mina favoriter, så att jag ser vilken av _mina_ orter som är bäst den veckan.
4. Som skidåkare med given ort vill jag se pudersäkerhet för varje vecka under säsongen och de tre bästa veckorna, så att jag kan välja när jag ska åka.
5. Som skidåkare vill jag jämföra två orter vecka för vecka i samma diagram.
6. Som skidåkare vill jag kunna dela en länk som återskapar exakt mina val.
7. Som skidåkare vill jag förstå vad siffrorna betyder och hur säkra de är.
8. Som utvecklare vill jag kunna uppdatera datan en gång per år med ett kommando, som bara hämtar den nya säsongen.

## Datamodell

Inga databaser. Data finns i tre former. Exakt format och scheman finns i `plan/design.md` (avsnitt 2–3).

### Ort (`packages/core`, handskriven, en enda fil, valideras med zod)

| Fält                            | Typ                                            | Krav                                                             |
| ------------------------------- | ---------------------------------------------- | ---------------------------------------------------------------- |
| `id`                            | string (slug)                                  | Obligatoriskt, unikt, används i URL:en. **Får aldrig ändras.**   |
| `name`                          | string                                         | Obligatoriskt                                                    |
| `country`                       | `"SE" \| "NO" \| "AT" \| "FR" \| "CH" \| "IT"` | Obligatoriskt                                                    |
| `region`                        | string                                         | Obligatoriskt, t.ex. "Jämtland", "Tyrolen"                       |
| `lat`, `lon`                    | number                                         | Obligatoriskt. Ska peka på skidområdet, inte på närmaste tätort. |
| `baseElevation`, `topElevation` | number (m ö.h.)                                | Obligatoriskt, `topElevation > baseElevation`                    |

Mäthöjden är härledd: `round((baseElevation + topElevation) / 2)`. Tidszonen är härledd från `country` (`TIME_ZONE_BY_COUNTRY`), så inget eget fält behövs.

40 orter: de 30 befintliga (SE 8, NO 4, AT 5, FR 5, CH 4, IT 4) plus Lech-Zürs, Obertauern, Engelberg, Andermatt, La Grave, Les Arcs, La Thuile, Alagna (Monterosa), Hemavan och Narvik.

### Rådata (lokal cache, ignoreras av git)

Timvärden för snöfall i cm från Open-Meteos archive-API per ort och säsong, hämtade med `elevation` satt till mäthöjden, i UTC (`timeformat=unixtime`) och med låst modell. Konvertering till lokal tid görs i core, eftersom API:ts `timezone` inte hanterar sommartid.

### Veckoaggregat (`data/`, genereras, committas)

Lagras som en fil per ort i kolumnformat (`data/weekly/<id>.json`) plus `data/meta.json`, enligt `formatVersion: 2` (v2 lade till temperatur och torrt puder 2026-12-04). `data/` är en vanlig katalog och ingen workspace. Logiskt innehåll per ort × säsong × vecka:

| Fält            | Betydelse                                                               |
| --------------- | ----------------------------------------------------------------------- |
| `season`        | t.ex. `"2024/25"` (start v.40 2024, slut v.17 2025)                     |
| `week`          | ISO-vecka i v.40–52 eller v.1–17. Vecka 53 slås ihop med vecka 52.      |
| `powderDays`    | antal dagar i veckan då en puderdag inträffade (se Kantfall och regler) |
| `dryPowderDays` | puderdagar där snön föll vid högst −5 °C i snitt (torrt puder)          |
| `max24hCm`      | största snöfallet under 24 timmar i följd                               |
| `totalCm`       | summa nysnö under veckan                                                |
| `meanTempC`     | veckans medeltemperatur i hela °C, `null` om temperatur saknas          |
| `complete`      | `false` om timdata saknas för veckan                                    |

Storlek: 40 orter × 30 veckor × 20 säsonger, cirka 24 000 rader. Det ska rymmas i några hundra kB okomprimerat.

### Härledda mått (räknas ut i `packages/core`, används av webben)

- **Pudersäkerhet** för ort + veckointervall + period = antal säsonger med `powderDays ≥ 1` i någon vecka i intervallet, delat med antalet säsonger där **alla** veckor i intervallet har `complete = true`. Visas som "X av N år".
- **Temperatur** för ort + veckointervall + period = median av intervallets medeltemperatur per fullständig säsong.
- **Torrt puder** = andelen av puderdagarna i intervallet (fullständiga säsonger) som var torra.
- **Median-cm** för ort + veckointervall + period = median av summan av `totalCm` över intervallet, per fullständig säsong.

## Behörighet

Inga roller och ingen inloggning. Allt innehåll är publikt och läsbart. Favoriter sparas bara i användarens webbläsare (localStorage).

## API

Inget HTTP-API i v1. Kontraktet är de funktioner och scheman som `packages/core` exporterar, och de används av både dataskriptet och webben. Signaturerna finns i `plan/design.md` (avsnitt 3).

| Del              | Innehåll                                                                                                                                                                    |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| zod-scheman      | `ResortSchema`, `ResortListSchema`, `WeeklyAggregateSchema`, `SeasonRowSchema`, `ResortWeeklyFileSchema`, `DatasetMetaSchema`; svarsschema för Open-Meteo (bara i skriptet) |
| Säsong och vecka | ISO-vecka från datum, säsongsetikett, säsongens veckor v.40–17, vecka 53 → 52                                                                                               |
| Puderdagar       | timserie → puderdagar per vecka (rullande 24 timmar)                                                                                                                        |
| Mått             | pudersäkerhet och median-cm för ort + veckointervall + period, ranking av orter                                                                                             |

Dataskriptet: `npm run data:build`

| Beteende             | Krav                                                                                                                                                               |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Fullständig hämtning | 20 avslutade säsonger för alla orter                                                                                                                               |
| Återupptagning       | Cachar rådata per ort och säsong och hämtar bara det som saknas                                                                                                    |
| Tempo                | Viktbudget under 90 % av gränserna per minut, timme och dygn, sparad mellan körningar. Exponentiell backoff vid 429 och 5xx. Avslutar snyggt när dygnsgränsen nås. |
| Validering           | zod på Open-Meteos svar. Avbryter med rapport vid orimliga data (negativa värden, 0 cm hela säsongen) och skriver inget.                                           |
| Kalibreringsrapport  | Skriver ut hur ofta puderdagsgränsen nås per ort                                                                                                                   |

## UI

### Startsida `/`: vecka → orter

- Väljare för veckointervall: start- och slutvecka i v.40–17. En vecka är standard.
- Förvald vecka: nästa vecka framåt om säsongen pågår, annars v.8.
- Filter: land (alla eller ett), period (5/10/20 säsonger, standard 10), växeln "Bara mina favoriter".
- Resultat: orterna rankade efter pudersäkerhet, med median-cm som andra sorteringsnyckel. Varje rad visar ort, land, "X av N år", en stapel och median-cm, och länkar till ortsidan med veckan medskickad.
- Alla val sparas i URL:en, t.ex. `?v=8-9&land=AT&ar=10&fav=1`.
- Tillstånd: tomt ("Inga orter matchar", t.ex. med favoritfilter och inga favoriter, då med en uppmaning att stjärnmärka orter).
- Inga fel vid körning, eftersom datan ingår i bygget. `/` förrenderas utan query: intro och ortlänkar förrenderas, men rankinglistan visar en neutral platshållare tills sidan är hydrerad och har läst URL:en, "i dag" och favoriterna. Det undviker konflikter vid hydrering.
- Mobil: raderna visas som kort på smala skärmar.

### Ortsida `/skidort/:id`: ort → veckor

- Rubrik med ortnamn och favoritstjärna. Ortfakta: land, region, dal- och topphöjd, mäthöjd.
- Topp 3-veckor med pudersäkerhet.
- Diagram: pudersäkerhet per vecka v.40–17. Median-cm visas i tooltip. Vecka från URL:en (`?v=`) markeras.
- Jämförelse: `?jamfor=<id>` ger två serier i samma diagram. Väljare för jämförelseort. Jämförelse med sig själv rensas bort.
- Periodväljare (5/10/20).
- Tabell med samma data som diagrammet, som tillgängligt alternativ.
- Okänt ort-id leder till 404-sidan.

### Om-sidan `/om`

Förklarar puderdag (≥ 15 cm på rullande 24 timmar där merparten föll samma dygn, och en lång dump kan ge puderdag flera dygn i rad), pudersäkerhet, mäthöjd, att v.53 räknas in i v.52, och modellens begränsningar: rutnät på ca 25–30 km (ERA5), underskattar toppar, bra för relativ ranking och inte för exakta cm. Källhänvisning till Open-Meteo enligt CC BY 4.0 med licenslänk och uppgift om att datan är bearbetad (aggregerad), samt "Innehåller modifierad Copernicus Climate Change Service-information".

### Design

- Ny visuell identitet tas fram av `ui-designer` och **godkänns av användaren som skisser innan den byggs**.
- Designtokens som CSS-variabler.
- Typsnitt från egen server och inbyggda SVG-ikoner. Ingen Google Fonts eller Font Awesome via CDN.
- Mobil först, från 360 px.

## Kantfall och regler

- **Puderdag:** ett kalenderdygn (lokal tid för orten) räknas som puderdag om ett fönster på 24 timmar i följd som **slutar** det dygnet har summa ≥ `POWDER_THRESHOLD_CM` **och minst hälften av fönstrets snö föll samma dygn**. Gränsen är 15 cm. Hälftenregeln lades till i T6: utan den räknas en dump både samma dag och nästa morgon, också över veckogränser.
  - Fönster kan sträcka sig över midnatt och över veckogräns. En dump på 8 + 8 cm över midnatt räknas.
  - Samma dump kan inte räknas som flera puderdagar på samma dygn, och en dump som helt föll ett dygn ger inte puderdag nästa dygn. En lång dump (t.ex. 30 cm på 36 timmar) kan däremot ge puderdag två dygn i rad.
  - Tid räknas i ortens lokala tid, inklusive sommartidsbyten (dygn med 23 eller 25 timmar).
  - 3 cm/dygn i 7 dygn ger 0 puderdagar.
- **Gränsen kalibreras:** värdet 15 cm låses först efter att kalibreringsrapporten granskats. Det är en konstant i `packages/core`.
- **Säsong:** v.40 år N till v.17 år N+1, etikett `"N/(N+1)%100"`. Bara avslutade säsonger tas med. En säsong räknas som avslutad när det gått 7 dagar efter söndag v.17, för ERA5:s fördröjning. Den pågående säsongen räknas aldrig.
- **Säsongsgräns:** fönstren för måndag v.40 får räkna med upp till 23 timmar från v.39, så att säsongsgränsen behandlas som en veckogräns. Timmar efter v.17 ignoreras.
- **Vecka 53** slås ihop med vecka 52 i samma säsong.
- **Saknad data:** en vecka med luckor får `complete = false`. Den säsongen räknas inte med i nämnaren för den veckan eller för intervall som innehåller veckan. Inget fylls i eller interpoleras.
- **Intervall:** startvecka ≤ slutvecka i säsongsordning (v.40 … v.52, v.1 … v.17). Ett intervall som v.51–2 över årsskiftet är giltigt. Ogiltiga URL-värden faller tillbaka på standard.
- **Lika pudersäkerhet:** sorteras på median-cm, sedan på namn (svensk sortering).
- **Period längre än tillgänglig data** visar det antal säsonger som finns ("X av N").
- **Ogiltiga `land`, `ar` eller `jamfor`** i URL:en ignoreras och faller tillbaka på standard.
- **Favoriter med borttagna ort-id** ignoreras tyst.

## Icke-funktionella krav

- **Prestanda:** ingen hämtning vid körning. All data finns i bygget eller som statiska JSON-filer.
- **Säkerhet och integritet:** inga cookies, ingen spårning, inga anrop till tredje part från webbläsaren. Inga personuppgifter behandlas.
- **Tillgänglighet:** WCAG 2.2 AA. Tangentbordsnavigering, synligt fokus, kontrast, etiketter på alla kontroller, tabell som alternativ till diagrammet.
- **SEO:** förrendering med React Router v8 framework-läge (v7 i den ursprungliga planen, se progress.md) (`prerender`). Unik `<title>` och beskrivning per ortsida, JSON-LD (`SkiResort`), sitemap som genereras från ortlistan, robots.txt.
- **Licens:** källhänvisning till Open-Meteo enligt CC BY 4.0, med licenslänk och uppgift om att datan är bearbetad, i sidfoten och på om-sidan. Copernicus-raden på om-sidan.
- **Open-Meteos kvot:** gratisgränserna är 600 per minut, 5 000 per timme och 10 000 viktade anrop per dygn. Den första fulla hämtningen beräknas till cirka 12 200 viktade anrop över 800 HTTP-anrop, alltså cirka 2,5 h körtid fördelad på 2 dygn. Skriptet måste därför kunna återupptas.
- **Struktur:** npm workspaces `apps/web`, `packages/core` och `scripts/data`, plus katalogen `data/`. Tester med Vitest från start. Ingen zod i klientbunten.

## Leveranser

PRD:n har fler än 15 acceptanskriterier och delas därför i fyra leveranser som kan granskas var för sig:

1. **Grund och data:** legacy-tagg, workspaces, `packages/core` med mått, dataskript, genererad data.
2. **Webb:** design, startsida, ortsida, om-sida.
3. **SEO och tillgänglighet:** förrendering, metadata, sitemap, WCAG-kontroll.
4. **Driftsättning och städning:** statisk hosting, borttagning av `backend/` och `frontend/`, uppdaterad `CLAUDE.md`.

## Acceptanskriterier

### Leverans 1: grund och data

- [ ] Nuvarande version är committad på `main` och taggad `v1-legacy`.
- [ ] Repot är npm workspaces med `apps/web`, `packages/core` och `scripts/data`. `npm run check` kör unicode-kontroll, formatkontroll, typecheck, lint och test i alla.
- [ ] Ortfilen innehåller 40 orter som valideras av `ResortSchema`. Ett test säkerställer unika `id` och `topElevation > baseElevation`.
- [ ] Puderdagar: tester visar att 15 cm under ett dygn ger 1, 8 + 8 cm över midnatt ger 1, 3 cm × 7 dygn ger 0, och att dygn med 23 och 25 timmar (sommartidsbyten) räknas rätt.
- [ ] Säsong: tester visar att 2024-12-30 hör till säsong 2024/25, vecka 53 räknas som vecka 52, och v.18 inte ingår.
- [ ] Pudersäkerhet: ett test visar att en vecka med `complete = false` en säsong ger nämnaren N−1.
- [ ] Intervall: ett test visar att v.51–2 över årsskiftet ger rätt veckor.
- [ ] Experimentet med `elevation` och modell (3 orter × 1 säsong × {nan, dal, mitt, topp}) är genomfört, och modellen är låst och dokumenterad i `meta.json`.
- [ ] `npm run data:build` hämtar 20 säsonger för alla orter, kan avbrytas och återupptas utan att hämta om cachad data, och skriver filer som validerar mot `ResortWeeklyFileSchema` och `DatasetMetaSchema`.
- [ ] `dataset.test.ts` i `npm run check` säkerställer exakt en datafil per ort och att `measuredAt` och gränsen stämmer med ortfilen och `POWDER_THRESHOLD_CM`.
- [ ] Skriptet avbryter utan att skriva när svaret innehåller negativa snövärden (test med fejkat svar).
- [ ] Kalibreringsrapporten är granskad och gränsen bekräftad eller justerad.

### Leverans 2: webb

- [ ] `ui-designer`:s skisser och designtokens är godkända av användaren.
- [ ] Startsidan: med `?v=9&land=AT` visas bara österrikiska orter, sorterade efter pudersäkerhet och sedan median-cm.
- [ ] Startsidan: att ladda om en URL med valda filter återskapar samma vy.
- [ ] Startsidan: "Bara mina favoriter" utan favoriter visar tomt läge med uppmaning.
- [ ] Ortsidan visar ortfakta, topp 3-veckor, diagram och tabell. Veckan från `?v=` är markerad.
- [ ] Ortsidan: `?jamfor=chamonix` visar två serier. `?jamfor=` med samma ort ignoreras.
- [ ] Okänt ort-id ger 404-sidan.
- [ ] Om-sidan förklarar puderdag, pudersäkerhet, mäthöjd och ERA5:s begränsningar och anger Open-Meteo som källa.

### Leverans 3: SEO och tillgänglighet

- [ ] Bygget producerar förrenderad HTML för `/`, `/om` och alla 40 `/skidort/:id`, var och en med unik `<title>`, beskrivning och JSON-LD på ortsidorna.
- [ ] `sitemap.xml` genereras från ortlistan och innehåller alla 42 sidor.
- [ ] Byggd sajt gör inga anrop till andra domäner (kontrolleras i bygget eller med Playwright).
- [ ] Startsida och ortsida går att använda med enbart tangentbord, och axe hittar inga allvarliga fel.
- [ ] Startsida och ortsida fungerar utan horisontell scroll på 360 px bredd.

### Leverans 4: driftsättning och städning

- [ ] Sajten är driftsatt som statisk sajt.
- [ ] `backend/` och `frontend/` är borttagna. `CLAUDE.md` och README beskriver den nya strukturen, och avvikelsen från standarden finns som ADR.

## Öppna frågor

- **Hosting:** Cloudflare Pages eller Netlify? Avgörs i leverans 4.
- **Open-Meteos viktningsformel** är härledd och inte exakt dokumenterad. Skriptets viktbudget tar höjd för det. Blir vikten högre krävs bara fler körningar.
- **Höjdkorrigering och modell:** det framgår inte av dokumentationen om `elevation` påverkar `snowfall`. "Best Match" blandar modeller över tid. Båda avgörs av experimentet i leverans 1, och om-sidan formuleras efter resultatet.
- **Höjder och koordinater för de 40 orterna:** samlas in och kontrolleras i leverans 1.
