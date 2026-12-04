# Visuell identitet: PuderSäkert v2

Status: vald av `ui-designer` (fria händer från användaren) · Datum: 2026-12-04 · Tokens: `apps/web/app/styles/tokens.css`

## Riktning: Snöalmanacka

Sajten ska kännas som en almanacka eller ett tabellverk för snö: varmt papper, bläckblå text, serif-siffror i stor grad och siffror som huvudperson. Det passar produkten. Svaret är statistik över 20 vintrar, inte en liveprognos, och formen ska säga "beprövat och lugnt", inte "larm och neon". Signaturelementet är **årsstapeln**: "8 av 10 år" ritas som 10 små segment där 8 är fyllda. Stapeln säger därmed exakt det texten säger, utan att låtsas vara mer exakt än datan.

Bortvalda:

- **Pistkarta** (grafiska pistfärger grön/blå/röd/svart): pistfärgerna har redan en betydelse (svårighetsgrad), som krockar med en datafärgskala.
- **Nattlig instrumentpanel** (mörkt först, neonaccenter, glas): känns som en live-väderapp och lovar en precision som ERA5-data inte har.

Skillnad mot v1: v1 hade Archivo + Inter, himmelsblått och orange. v2 har serif + Plex, papper och indigo bläck, och ingen orange accent (ockran finns bara som jämförelseserie).

## Typsnitt (självhostade via Fontsource)

| Roll                                         | Paket                                | Import                                                 | Familj i CSS               |
| -------------------------------------------- | ------------------------------------ | ------------------------------------------------------ | -------------------------- |
| Rubriker, ortnamn, stora siffror, ordmärke   | `@fontsource-variable/fraunces`      | `import "@fontsource-variable/fraunces/opsz.css"`      | `"Fraunces Variable"`      |
| Brödtext, kontroller, tabeller, diagramaxlar | `@fontsource-variable/ibm-plex-sans` | `import "@fontsource-variable/ibm-plex-sans/wght.css"` | `"IBM Plex Sans Variable"` |

- Båda är OFL-1.1 och variabla. Fraunces `opsz.css` ger axlarna `wght` 100–900 och `opsz`, så att rubriker får display-snitt automatiskt (`font-optical-sizing: auto`, standard). Plex `wght.css` ger 100–700.
- **Bara upprätt stil.** Importera inte `*-italic.css`. Kursiv behövs inte.
- **Subset:** CSS-filerna deklarerar alla subsets med `unicode-range`. Webbläsaren hämtar bara `latin` för svensk text (U+0000–00FF täcker å ä ö é ü). Latin-filerna är ca 67 kB (Fraunces opsz) och 46 kB (Plex), woff2. Vite kopierar övriga subsets till `dist/`, men de laddas aldrig.
- Vikter som används: Plex 400, 500, 600. Fraunces 560 (`--font-weight-display`) och 700 för stora siffror.
- Siffror: sätt `font-variant-numeric: tabular-nums` på tabeller, ranking, axlar och "X av N år" så att kolumner står rakt.
- `font-display: swap` finns redan i Fontsource-CSS:en. Ingen preload behövs i v1.

## Ikoner

**`lucide-react`** (ISC, en ESM-export per ikon, tree-shakas, ca 0,5 kB per ikon, ingen nätverkstrafik). Använd bara namngivna importer.

| Ikon           | Används till                                                        |
| -------------- | ------------------------------------------------------------------- |
| `Star`         | favoritknapp (kontur = ej favorit, `fill="currentColor"` = favorit) |
| `ArrowLeft`    | "Alla orter" på ortsidan, 404                                       |
| `ChevronDown`  | egen pil på `<select>` (`appearance: none`)                         |
| `Mountain`     | ortfakta (höjder)                                                   |
| `SearchX`      | tomt läge                                                           |
| `ExternalLink` | externa länkar i sidfot och på om-sidan                             |

Storlek `1.25em` (följer texten), `strokeWidth={1.75}`, `aria-hidden="true"` när ikonen står bredvid text. Ikonknappar (stjärnan) har `aria-label`. Vill vi slippa beroendet går det att kopiera in dessa 6 SVG:er som komponenter i `app/components/icons/`. Det är ett likvärdigt val.

## Grundregler för alla komponenter

- **Fokus:** `:focus-visible { outline: var(--focus-ring-width) solid var(--color-focus); outline-offset: var(--focus-ring-offset); }` globalt. Ta aldrig bort outline utan ersättning.
- **Klickytor:** knappar, chip, stjärnor och select har `min-block-size: var(--tap-target)`.
- **Hover** ändrar aldrig layout, bara färg, bakgrund eller understrykningstjocklek. Hover-stilar läggs i `@media (hover: hover)`.
- **Vald** markeras alltid med två signaler, färg plus form/vikt (fylld vs kontur, fet vikt, bock, etikett).
- **Inaktiv:** undvik. Ogiltiga val visas inte alls (t.ex. "till"-veckor före "från"). Behövs det: `opacity: 0.5`, `cursor: not-allowed` och `aria-disabled`.
- **Rörelse:** bara `--duration-*` och `--ease-out`. Tokens sätts till 0.01ms under `prefers-reduced-motion`, så komponenter behöver ingen egen media query. Inga animationer av rankingens ordning, inget skimmer på skelett.
- **Almanackslinjen:** sidhuvud och sidfot avgränsas av en tjock linje (`--rule-heavy`, `--color-text`) med en tunn linje (`--border-width`, `--color-border`) under/över. Det är identitetens återkommande grafiska element. Använd den inte på fler ställen.

## Ordförråd för statistiken

Samma ord överallt, så att besökaren känner igen siffrorna från startsidan till ortsidan. Gränsen för puderdag skrivs alltid från `POWDER_THRESHOLD_CM`, aldrig som siffra i koden.

| Begrepp            | Skriv                                                                                                                                                                                                                                                                                                                                                                                                         | Skriv inte                                                                        |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| Chansnivå          | **Mycket goda chanser / Goda chanser / Små chanser / Nästan aldrig**, alltid från `CHANCE_LEVELS` (gränser via `formatChanceLimits`: "45 % eller mer", "30–44 %", "10–29 %", "under 10 %"). Står i ord bredvid "X av N vintrar" i ranking, ortsida och tooltip.                                                                                                                                               | färg ensam, egna gränser i koden, "hög/låg säkerhet"                              |
| Pudersäkerhet      | **Puder 4 av 20 vintrar** (etikett "Puder", värde `formatSafety`), efter nivån: "Goda chanser · Puder 7 av 20 vintrar". I tabellen rubriken "Vintrar med puder" och "4 av 10", smal tabell med jämförelse "4/10".                                                                                                                                                                                             | säsonger, år, procent i listan, andel                                             |
| `medianCm`         | **Normalt 20 cm nysnö under veckan** (under v.8 i rankingen, i löptext och tooltip). Rankingens kolumnrubrik: "Nysnö v.8" (veckorna från urvalet). Tabellens rubrik: "Nysnö ett normalt år". Teckenförklaringen: "Nysnö: cm som brukar falla ett normalt år".                                                                                                                                                 | median (i rubrikläget), "typiskt snöfall", bara "20 cm" utan etikett              |
| Temperatur         | **Normalt −8 °C** (`formatTemp`/`formatTypicalTemp` i `lib/weather.ts`): hela grader, riktigt minustecken (U+2212), hårt mellanslag före °C, plustecken för plusgrader ("+2 °C"), "0 °C" utan tecken. Samma "Normalt" som för nysnön, eftersom båda är ett normalt år. Smal tabell med jämförelse: "−8°".                                                                                                     | "runt −8 grader", decimaler, bindestreck som minus, "medeltemperatur" i rankingen |
| Torrt puder        | **Oftast torrt puder** (andel torra puderdagar minst 70 %), **Både torrt och blötare snö** (40–69 %), **Oftast blötare snö** (under 40 %), från `POWDER_QUALITIES`. Tabellen: "torrt", "blandat", "blötare" under rubriken "Temperatur och puder". Visas bara när minst 3 vintrar gav puder (`MIN_POWDER_WINTERS_FOR_QUALITY`). Gränsen skrivs från `DRY_POWDER_MAX_C` ("snön föll vid −5 °C eller kallare"). | procent för torrhet, "pudersnö" om blöt snö, egna gränser i koden                 |
| Puderdag           | "ett dygn med minst {gräns} cm nysnö"                                                                                                                                                                                                                                                                                                                                                                         | ≥-tecken i löptext                                                                |
| Period             | "de senaste 20 vintrarna" (standard `DEFAULT_SEASON_COUNT` = 20), chip-suffix "vintrar"                                                                                                                                                                                                                                                                                                                       | säsonger, år                                                                      |
| Veckor med datum   | Veckoväljaren "v.8 · 22–28 feb", rubriken "Säkrast puder v.8 (22–28 feb)" (`formatWeekOption`, `formatWeeksWithDates`). Datumen gäller säsongen efter den senaste i datan (`calendarSeason`). Löptext på ortsidan: "början av januari", "mitten av mars" (`formatSeasonTime`).                                                                                                                                | datum utan veckonummer, siffermånader                                             |
| Rutorna            | Rankingen: fyllda rutor först, ingen tidsordning ("En ruta per vinter, fylld om den gav puder"). Ortsidan ("Bästa period"): äldst till vänster med vinterns namn som `title`.                                                                                                                                                                                                                                 |                                                                                   |
| Diagrammets y-axel | "alla", "hälften", "inga" (andel vintrar, oberoende av 5/10/20)                                                                                                                                                                                                                                                                                                                                               | 0–100 %                                                                           |

Om-sidan har avsnittet "Så läser du siffrorna" (`/om#sa-laser-du-siffrorna`, `ABOUT_NUMBERS_PATH` i `lib/format.ts`) med nivåerna och deras gränser ur `CHANCE_LEVELS`, rutorna och kalenderremsan. Startsidans teckenförklaring och ortsidans "Bästa period" länkar dit.

## Komponenter

Mått i skisserna: `│` = kant, `▮` = fyllt årssegment, `▯` = tomt årssegment.

### Sidhuvud

```
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━  ← --rule-heavy, --color-text
PuderSäkert                               Orter   Om datan
Vilken vecka ger oftast puder?
────────────────────────────────────────────────────────  ← --border-width, --color-border
```

- Ordmärke: Fraunces, `--font-size-xl`, `--font-weight-display`, `--color-text`, är en länk till `/`. Tagline: Plex `--font-size-sm`, `--color-text-muted`. Taglinen visas inte på `/`, eftersom startsidans ingress har samma fråga som synlig H1. På `/` ligger sidhuvudet genomskinligt ovanpå ingressens foto, utan linje under (se Ingress med foto). På övriga sidor visas den i alla bredder.
- Navigering: `<nav aria-label="Huvudmeny">`, länkar Plex 500 `--font-size-sm`. Aktiv sida: `aria-current="page"` och understrykning 2px i `--color-accent` (form + färg).
- Hover: understrykning. Fokus: global ring.
- Tokens: `--color-bg`, `--color-text`, `--color-text-muted`, `--color-accent`, `--rule-heavy`, `--space-4`/`--space-5` (vertikalt), `--gutter`, `--content-max`.
- Inte sticky. Sidan är kort, och sticky tar yta på mobil.

### Ingress med foto (startsidan)

```
Mobil (360)                          Desktop (≥ 48rem)
┏━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┓   ┏━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┓
┃PuderSäkert    Orter Om datan┃   ┃PuderSäkert                           Orter  Om datan┃
┃                             ┃   ┃                                                      ┃
┃Vilken vecka ger             ┃   ┃Vilken vecka ger                                      ┃
┃oftast puder?                ┃   ┃oftast puder?                                         ┃
┃Statistik från 20 vintrar …  ┃   ┃Statistik från 20 vintrar …        åkare ~~ snörök ~~   ┃
┃[Se säkraste orterna ↓]      ┃   ┃[Se säkraste orterna ↓]                               ┃
┃            åkare ~~ snörök ┃   ┃                                     skugga ▓▓▓▓▓▓▓▓  ┃
┗━━━━━━ foto, 58svh ━━━━━━━━━━┛   ┗━━━━━━━━━━━━━━━━━━━ foto, 76svh ━━━━━━━━━━━━━━━━━━━━━━━┛
Säkrast puder v.8                    Säkrast puder v.8
Andel av de senaste …                Andel av de senaste …
▮▮▮▮▮▮▮▮▯▯ 8 av 10 år betyder …      ▮▮▮▮▮▮▮▮▯▯ 8 av 10 år betyder …
[filter] [lista]                     [filter] [lista]
```

- **Fotot:** Hendrik Morkel, Tokachi, Hokkaido (Unsplash License). En åkare med lång snörök i en orörd sluttning, mest vit snö, en mjuk skugga nere till höger. Visas i **full färg och obehandlat**: ingen toning, ingen mask, ingen uttoning och ingen slöja. Snön är ljus nog för mörk text utan hjälp (uppmätt, se nedan).
- **Helbredd från skärmens överkant**, kant till kant. Minsta höjd `--hero-height` (58svh) på mobil och `--hero-height-md` (76svh) från 48rem. Höjden är `min-block-size`, så texten kan aldrig flyta ut ur fotot vid zoom. Bakom bilden ligger `--color-photo-snow` som platshållare, så att texten är läsbar innan bilden laddats, också i mörkt läge.
- **Sidhuvudet ligger genomskinligt ovanpå** (`.site-header--over-photo`, bara på `/`): `position: absolute`, ingen linje under. Almanackslinjen överst finns kvar i `--color-photo-text`. Textblocket börjar under sidhuvudet (`--site-header-height` + `--space-4`, från 48rem + `--space-7`). På ortsidan, om-sidan och 404 ser sidhuvudet ut som förut.
- **Text på fotot har fasta färger.** Fotot är ljust i båda färglägena, så ingressen och sidhuvudet på `/` sätter om `--color-text`, `--color-text-muted`, `--color-accent(-hover)` och `--color-focus` lokalt till `--color-photo-*` och `color-scheme: light`. Sidan under fotot följer temat.
  - H1: Fraunces `--font-size-display` (36 → 61 px vid 1280, max 66), `text-wrap: balance`, `--color-photo-text`.
  - Ingress "Statistik från 20 vintrar för 40 orter i Norden och Alperna." `--font-size-lg`, `--color-photo-text-muted`, max `--hero-lead-max`.
  - Länk som ser ut som en knapp, "Se säkraste orterna ↓" (pilen `aria-hidden`): `--color-photo-accent` / `--color-photo-on-accent`, `--radius-md`, `--tap-target`, hover `--color-photo-accent-hover`. Fokusring `--color-photo-focus` med 2 px avstånd, så den syns mot snön runt knappen.
  - Textblocket är högst `--hero-text-max` brett och står uppe till vänster, i linje med sidans innehållskant.
- **Beskärning:** från 48rem `object-fit: cover` och `object-position: 50% 58%`, så åkaren hamnar till höger om texten. Mobil: bilden ritas `--hero-zoom-mobile` (140 %) av ingressens höjd och visar övre delen (`object-position: 56% 0`), så att åkaren och snöröken hamnar under texten i stället för bakom den.
- **Länken till rankingen:** `href="#rankingen"` på sektionen som finns redan före hydrering. Med JS scrollar den mjukt till rubriken "Säkrast puder …" (`scrollIntoView`, direkt utan animering vid `prefers-reduced-motion: reduce`) och lägger fokus på rubriken (`tabIndex={-1}`), så att nästa Tab går in i filtren. URL:en ändras inte.
- **Rankingens ordning:** rubrik, mening om andel, teckenförklaring, filter, lista. Rubriken står först så att länken landar på en rubrik med filtren direkt under.
- **Teckenförklaring** (`SeasonBarKey`): en årsstapel med 8 av 10 och texten "8 av 10 år betyder minst en puderdag den veckan i 8 av de 10 senaste vintrarna", under rubrikens mening.
- **Kontrast, uppmätt** mot fotots pixlar under texten (Range-rektanglar per textrad, texten dold, skärmbild läst pixel för pixel) vid 360, 390, 768, 1024, 1280, 1440, 1920 och 2560 px i båda lägena. Sämsta pixel: H1 7,96:1, ingressen 5,83:1, sidhuvudets ordmärke och länkar 9,09:1. Knappen (indigo) mot den mörkaste snön under texten ca 4,5:1, vit text på knappen 9,66:1. Mot platshållaren `--color-photo-snow`: 13,30 / 8,64 / 7,53:1. Ingen slöja behövs.
- **Teknik:** `<picture>` med AVIF, WebP och JPEG, `srcset` 1200w/2400w och `sizes="(max-width: 47.99rem) 280vw, 100vw"` (mobilen visar bilden inzoomad). `width`/`height` satta, bilden ligger absolut i ingressen, så den kan inte flytta något. LCP: `loading="eager"`, `fetchpriority="high"` och `<link rel="preload" as="image" type="image/avif" imagesrcset … imagesizes …>` via routens `links()`. Källorna delas i `features/home/heroImage.ts`.
- **`alt=""`:** bilden är stämning. H1:an bär budskapet, och en uppläst bildbeskrivning före rubriken vore brus.
- Självhostad i `public/images/puder-tokachi-{1200,2400}.{avif,webp,jpg}`. Fotograf, källa och licens står i `public/IMAGE-CREDITS.md` och på om-sidan.

### Veckoväljare och filter (startsidan)

```
Mobil (360)                              Desktop (≥ 48rem)
┌──────────────────────────────┐        VECKA                      LAND                                      PERIOD
│ VECKA                        │        [Från v.8 ▾] – [Till v.9 ▾] (Alla)(Sverige)(Norge)(Österrike)…      (5)(10)(20) år
│ [Från v.8      ▾]            │        ☐ Bara mina favoriter
│ [Till v.9      ▾]            │
│ LAND                         │
│ (Alla)(Sverige)(Norge)       │
│ (Österrike)(Frankrike)…      │   ← chip radbryts, aldrig horisontell scroll
│ PERIOD                       │
│ ( 5 )( 10 )( 20 ) år         │
│ ☐ Bara mina favoriter        │
└──────────────────────────────┘
```

- **Mobil (under 48rem): hopfällt.** Filtren ligger bakom en `<button aria-expanded aria-controls>` direkt under ingressen, så att svarsraden och listan kommer högt upp. Knappen är full bredd, `--color-surface`, kant `--color-border-strong`, `--radius-md`, minst `--tap-target`. Två rader: "Ändra vecka, land och period" (`--font-size-sm`, semibold, `--color-accent`) och urvalet "v.8 · Alla länder · 20 vintrar" (+ "· Bara favoriter") i `--color-text`, semibold. `ChevronDown` till höger, roterar 180° när panelen är öppen (`--duration-fast`). Stängt från början, även vid förrendering. Från 48rem döljs knappen och panelen visas alltid.
- `<form>` utan submit. Ändringar skrivs direkt till URL:en.
- **Vecka:** två `<select>` med synliga `<label>` ("Från", "Till"). Alternativ i säsongsordning v.40 … v.52, v.1 … v.17, med texten "v.8". "Till" visar bara veckor ≥ "Från" i säsongsordning och har som första alternativ samma vecka som "Från". Egen pil (`ChevronDown`), `appearance: none`, bakgrund `--color-surface`, kant `--border-width` `--color-border-strong`, radie `--radius-md`, höjd `--tap-target`, `--font-size-md` (aldrig under 16 px, annars zoomar iOS).
- **Land och period:** radiogrupper i `<fieldset>` med `<legend>` i små versaler (`--font-size-xs`, `--font-weight-semibold`, `--letter-spacing-caps`, `--color-text-muted`). Riktiga `<input type="radio">`, visuellt dolda, med label som chip.
  - Chip, normal: `--color-surface`, kant `--color-border-strong`, text `--color-text`, `--radius-full`, `--tap-target` högt, padding `--space-3`/`--space-4`.
  - Hover: bakgrund `--color-surface-sunken`.
  - Vald: bakgrund `--color-accent`, text `--color-on-accent`, `--font-weight-semibold` (fylld + fet).
  - Fokus: global ring på chipet via `:has(:focus-visible)`.
  - Land skrivs ut med svenskt namn, inte landskod.
- **Favoriter:** `<input type="checkbox">` med label, inte en switch-imitation. Bock i `--color-accent` (`accent-color`).
- Grupperna har `--space-5` mellan sig, och `--space-2` mellan etikett och kontroll. Från 48rem: vecka och land på första raden, period och favoriter till höger. Panelen ligger direkt på `--color-bg`, ingen ruta.

### Rankad ortlista

Rubrik ovanför listan: "Säkrast puder v.8–9" (Fraunces `--font-size-xl`), plus en fråga i `--color-text-muted`: "Hur många av de senaste 10 vintrarna gav minst en puderdag under v.8–9? En puderdag är ett dygn med minst 10 cm nysnö." Under den teckenförklaringen (`SeasonBarKey`): exempelstapel med rutorna, "Nysnö ett normalt år" förklarat och länken "Så läser du siffrorna".

Listan är en `<ol>`, så rangordningen finns semantiskt.

**Desktop-rad (≥ 48rem)**, CSS grid med kolumnerna `3ch | 1fr | minmax(8rem, 16rem) | 16ch | 8ch | var(--tap-target)`. Ovanför listan en rubrikrad (`aria-hidden`, små versaler, linje i `--color-border-strong`): "PUDER" över stapel och siffra, "TYPISKT SNÖFALL" högerställt över cm. I raderna finns etiketterna kvar visuellt dolda för skärmläsare.

```
                              PUDER                   TYPISKT SNÖFALL
 1   St. Anton am Arlberg     ▮▮▯▮▮▮▮▮▮▮   9 av 10 vintrar   58 cm   ☆
     Österrike · Tyrolen
───────────────────────────────────────────────────────────────────
 2   Engelberg                ▮▯▮▮▮▮▯▮▮▮   8 av 10 vintrar   61 cm   ★
     Schweiz · Obwalden
```

**Mobilkort (< 48rem):**

```
┌────────────────────────────────────┐
│ 1  St. Anton am Arlberg         ☆  │
│    Österrike · Tyrolen             │
│    ▮▮▯▮▮▮▮▮▮▮                      │
│    Puder 9 av 10 vintrar           │
│    Normalt 58 cm nysnö under v.8   │
└────────────────────────────────────┘
```

- **Rangnummer:** Fraunces, `--font-size-lg`, `--font-weight-bold`, `--color-text-muted`, tabular-nums.
- **Ortnamn:** Fraunces `--font-size-lg` `--font-weight-display`, `--color-text`. Det är den enda länken i raden (till `/skidort/:id?v=8-9`). Med `::after { position:absolute; inset:0 }` blir hela raden klickbar. Raden har `position: relative`.
- **Land · region:** Plex `--font-size-sm`, `--color-text-muted`.
- **Årsstapeln:** N segment (5, 10 eller 20, lika med faktiskt antal säsonger N) i en flexrad med `gap: var(--season-segment-gap)`, höjd `--season-bar-height`, radie `--radius-sm`. I rankingen står de fyllda segmenten först (ingen historik skickas in). På ortsidan står de i tidsordning, äldsta vintern till vänster, och varje segment har `title` "2019/20: puder" eller "2019/20: inget puder" (`winterHistory` i `lib/seasonHistory.ts`, samma urval som `powderSafety`). Fyllda segment: bakgrund i nivåns färg (`data-level` → `--color-chance-<id>`). Tomma segment: ingen fyllning, kant `--border-width` `--color-border-strong`. Fylld och tom skiljs alltså åt både av form och av färg. `ratio === null`: alla segment streckade i `--color-chance-none` och texten "Data saknas". Stapeln är `aria-hidden`, och texten bredvid bär informationen.
- **"Puder 9 av 10 vintrar":** etiketten "Puder" i `--font-weight-regular` `--color-text-muted`, värdet i Plex `--font-weight-semibold`, `--color-text`, tabular-nums. Procent visas inte i listan.
- **Nysnö ett normalt år:** "58 cm", `--color-text-muted`, högerställt. På mobil "Normalt 58 cm nysnö under v.8" på samma rad som puder när det får plats, annars på raden under (flex-wrap). `null` ger "–".
- **Stjärna:** `<button aria-pressed aria-label="Spara St. Anton am Arlberg som favorit">` (eller "Ta bort … från favoriter"), `--tap-target` × `--tap-target`, `position: relative; z-index: var(--z-raised)` ovanpå radlänken. Kontur `Star` i `--color-text-muted`. Som favorit: fylld `Star` i `--color-accent`.
- **Rad:** padding `--space-4` vertikalt, avdelare `--border-width` `--color-border`. Hover: bakgrund `--color-surface-sunken`, ortnamnet understruket. Fokus på länken: ringen ritas på `::after`-ytan (`a:focus-visible::after { outline: … }`) så att hela raden ringas in.
- **Mobilkort:** `--color-surface`, `--radius-lg`, `--shadow-sm`, kant `--color-border`, `--space-3` mellan korten, padding `--space-4`. Stjärnan uppe till höger.
- **Före hydrering:** 8 skelettrader med samma höjd som riktiga rader. Grå block `--color-surface-sunken`, ingen animation. Listan har `aria-busy="true"` och en visuellt dold text "Rankingen laddas". Ingen layoutförskjutning när datan kommer.
- **Rörelse:** när filtret ändras byts listan utan animation. Segmentens fyllning tonar in (`background-color var(--duration-fast) var(--ease-out)`).

### Ortsidan: rubrik, fakta och topp 3 (ersatt, se "Bästa period och kalenderremsa")

```
← Alla orter (v.8)

St. Anton am Arlberg                         ☆ Spara som favorit
Österrike · Tyrolen

┌ Dalstation ─┐ ┌ Topp ───────┐ ┌ Mäthöjd ─────┐
│ 1 304 m     │ │ 2 811 m     │ │ 2 058 m      │   ← <dl>, 3 kolumner från 40rem, annars 1 kolumn med 3 rader
└─────────────┘ └─────────────┘ └──────────────┘

Säkraste veckorna
Veckorna som gav puder flest av de senaste 10 vintrarna. Så läser du siffrorna
┌──────────────────────┐ ┌──────────────────────┐ ┌──────────────────────┐
│ 1                    │ │ 2                    │ │ 3                    │
│ v.6                  │ │ v.8                  │ │ v.3                  │   ← Fraunces --font-size-2xl
│ ▮▮▮▮▮▮▮▮▮▮           │ │ ▮▮▮▮▮▮▮▮▮▯           │ │ ▮▮▮▮▮▮▮▮▮▯           │
│ Puder 10 av 10 vintr.│ │ Puder 9 av 10 vintrar│ │ Puder 9 av 10 vintrar│
│ Normalt 71 cm nysnö  │ │ Normalt 58 cm nysnö  │ │ Normalt 52 cm nysnö  │
└──────────────────────┘ └──────────────────────┘ └──────────────────────┘
```

- Tillbakalänk: `ArrowLeft` + "Alla orter", med vald vecka i texten om `?v=` finns. `--font-size-sm`, `--color-accent`.
- H1: Fraunces `--font-size-2xl`, `--line-height-tight`. Stjärnan har här synlig text ("Spara som favorit" / "Sparad som favorit") och samma tillstånd som i listan.
- Fakta: `<dl>` i tre kolumner i alla bredder (på mobil kompakt: `--space-2`/`--space-3` padding och `<dd>` i `--font-size-lg`, från 40rem `--font-size-xl`). `<dt>` i små versaler (`--font-size-xs`, `--letter-spacing-caps`, `--color-text-muted`), `<dd>` Fraunces tabular-nums. Höjder med mellanslag som tusentalsavgränsare (`Intl.NumberFormat("sv")`). Mäthöjden har en hjälptext: "Data hämtas för mäthöjden, mitt emellan dal och topp."
- Topp 3: `<ol>` med kort. Under 40rem är kortet liggande: placering och veckonummer till vänster, stapel, "Puder X av N vintrar" och "Normalt Y cm nysnö under veckan" till höger. Vilka vintrar som gav puder står som visuellt dold text efter siffran ("(2015/16, 2016/17, …)"). Det halverar höjden på mobil.
  Kortet: `--color-surface`, `--radius-lg`, `--shadow-sm`, padding `--space-4`. Placeringen i `--color-text-muted`. Kortet för veckan som är markerad via `?v=` får `--color-highlight` som bakgrund och etiketten "Din vecka". En kolumn under 40rem, tre från 40rem.
- Tokens: `--space-5` mellan sektioner, `--space-7` mellan huvudblock.

### Diagram: vintrar med puder, vecka för vecka

Rubrik "Vintrar med puder, vecka för vecka". Legenden avslutas med axelförklaringen "Stapelns höjd: hur många av de senaste 10 vintrarna som gav puder den veckan".

```
Vintrar med puder, vecka för vecka ■ St. Anton am Arlberg   ◆── Engelberg
                                   [Jämför med: Ingen ▾]  Period ( 5 )(10)(20)
  alla ┤                       ┊        ◆
      │                ▆   ◆──┊─◆──▆──◆ █
hälften┤       ◆──◆──▆ █ ▆ █  ┊ █  █  █ █ ▆
      │  ◆──▂──▃  █  █ █ █ █  ┊ █  █  █ █ █ ▅ ▃
  inga ┼──┴──┴──┴──┴──┴─┴─┴─┴──┊─┴──┴──┴─┴─┴─┴─┴──
       40    44    48    52   ┊ 4     8▲   12   16
                            nyår       v.8
      ┌────────────────────────────────────┐
      │ v.8                                │  ← tooltip vid aktiv vecka
      │ ■ St. Anton                        │
      │   Puder 9 av 10 vintrar · typiskt  │
      │   snöfall 58 cm                    │
      │ ◆ Engelberg  Puder 7 av 10 … 61 cm │
      └────────────────────────────────────┘
```

- `<figure>` med `<figcaption>` (rubrik + legend). SVG med `viewBox` och `width: 100%`, höjd `--chart-height` (mobil) eller `--chart-height-md` (≥ 48rem). Inga fasta pixelbredder, så 360 px fungerar.
- **Y-axel:** orden "inga", "hälften" och "alla" (bredd `--chart-y-axis`). Stödlinjer vid 25 och 75 % från 48rem, utan etikett. Etiketter Plex `--font-size-xs` `--color-chart-axis`. Stödlinjer `--color-chart-grid`, 1px.
- **X-axel:** 30 veckor. Etiketter var fjärde vecka på mobil (40, 44, 48, 52, 4, 8, 12, 16), varannan från 48rem, alla från 80rem. Den markerade veckan har alltid etikett. En streckad vertikal linje mellan v.52 och v.1 med texten "nyår" (`--color-chart-axis`).
- **Staplar:** bredd ca 70 % av kolumnen, endast överkanten rundad (`--radius-sm`). Fyllning i veckans nivåfärg (`week-chart__bar--<id>`). Tooltipen har nivån i ord med färgruta (bara för huvudorten). Ingen data: streckad kontur `--color-chance-none`. 0 % ritas som en 2px-linje vid baslinjen, så att 0 skiljer sig från saknad data.
- **Markerad vecka (`?v=`):** band bakom kolumnen i `--color-highlight`, etikett i fetstil `--color-text`, och en liten triangel ▲ under axeln. Valet bärs alltså av form och text, inte bara av färg.
- **Jämförelseserie (`?jamfor=`):** linje 2px `--color-compare` med romb-markörer (4px) per vecka. Linjen ritas med en kontur i `--color-surface` (`paint-order: stroke`, 4px) så att den syns ovanför staplar av alla steg. Hoppa över veckor utan data (bruten linje). Legend med text: "■ Huvudort" och "◆── Jämförelseort". Formen skiljer serierna åt, inte bara färgen.
- **Väljare:** `<select>` "Jämför med", första alternativet "Ingen jämförelse", orter grupperade per land (`<optgroup>`), den egna orten utesluten. Periodväljaren är samma chip-radiogrupp som på startsidan.
- **Tooltip / aktiv vecka:** varje vecka har en osynlig träffyta i full höjd. Hover (mus) eller tryck (touch) gör veckan aktiv. Tooltipen: `--color-surface`, kant `--color-border`, `--radius-lg`, `--shadow-md`, padding `--space-3`, `--font-size-sm`, `z-index: var(--z-tooltip)`. Innehåll: veckan (Fraunces), sedan per serie symbolen, ortnamnet i halvfet och på raden under "Puder X av N vintrar" och på egen rad "Normalt Y cm nysnö under veckan", i `--color-text-muted`.
  - **Under 48rem** ligger avläsningen som ett kort under x-axeln, inte över staplarna (på 360 px täckte den annars halva diagrammet). Ytan har `min-block-size: var(--chart-readout-min)` så att sidan inte hoppar. Utan aktiv vecka visas tipset "Peka eller tryck på en vecka för att se siffrorna." (`aria-hidden`, utanför live-regionen så att den är tom i viloläge).
  - **Från 48rem** ligger tooltipen överst i plot-ytan ovanför kolumnen och kläms inom diagrammets bredd. Avläsningen är ett absolut positionerat grid-barn med `grid-area: plot`, så plot-ytan är referensen.
- **Nyår:** etiketten "nyår" står överst vid den streckade linjen, i `--color-chart-axis` på `--color-bg`.
- **Tangentbord:** SVG:n har `aria-hidden="true"`. Runt den finns en `<div tabindex="0" role="group" aria-label="Diagram. Byt vecka med vänster- och högerpil. Samma data finns i tabellen nedan.">`. Pilar flyttar aktiv vecka (Home/End: första/sista), Esc döljer tooltipen. Tooltip-texten ligger i ett element med `aria-live="polite"` utanför SVG:n. Fokusringen ritas runt hela diagrammet. Inget fokuserbart element ligger inuti `aria-hidden`.
- **Startläge:** aktiv vecka = markerad vecka om den finns, annars ingen tooltip.
- **Rörelse:** staplarnas höjd övergår (`transform: scaleY`, `transform-origin: bottom`) med `--duration-base` vid periodbyte. Ingen animation vid första renderingen.

### Tabell

```
Alla veckor i siffror, senaste 10 vintrarna
┌───────┬───────────────────┬─────────────────┬───────────────────┬─────────────────┐
│ Vecka │ St. Anton         │                 │ Engelberg         │                 │
│       │ Vintrar med puder │ Nysnö ett normalt år │ Vintrar med puder │ Nysnö ett normalt år │
├───────┼──────────────────┼────────┼──────────────────┼────────┤
│ v.40  │ 0 av 10          │  2 cm  │ 1 av 10          │  4 cm  │
│▌v.8   │ 9 av 10   Vald   │ 58 cm  │ 7 av 10          │ 61 cm  │ ← --color-highlight + 3px vänsterkant --color-accent
│ v.9   │ 8 av 10          │ 49 cm  │ …                │        │
└───────┴──────────────────┴────────┴──────────────────┴────────┘
```

- Riktig `<table>` med `<caption>`. `<th scope="col">` och vecka som `<th scope="row">`. Vid jämförelse: två rubrikrader, ortnamnen med `colspan="2"` och `scope="colgroup"`.
- Plex `--font-size-sm`, tabular-nums, siffror högerjusterade. Padding `--space-2` × `--space-3`. Rubriker `--font-weight-semibold`, `--color-text-muted`. Radavdelare `--border-width` `--color-border`. Ingen zebra.
- Markerad vecka: bakgrund `--color-highlight`, `box-shadow: inset var(--rule-heavy) 0 0 var(--color-accent)` och texten "Vald" (`--font-size-xs`, `--font-weight-semibold`) i cellen. Topp 3-veckorna får en liten siffra "1", "2" eller "3" efter veckan, med visuellt dold text "(plats 1)".
- 360 px: utan jämförelse ryms tre kolumner bekvämt. Med jämförelse (5 kolumner) skriv "9/10" i stället för "9 av 10" under 40rem, minska cellernas sidopadding till `--space-2` och lägg "Vald" på egen rad under veckan. Då ryms tabellen på 360 px. `<div role="region" aria-label="Tabell" tabindex="0">` med `overflow-x: auto` finns kvar som skyddsnät. Sidan får aldrig scrolla horisontellt.
- Ortnamnen i rubrikraden (`scope="colgroup"`) i Fraunces `--font-size-md`, `--color-text`, med en linje i `--color-border-strong` under, så att grupperna syns.
- Tabellen är högst `--table-max` (52rem) bred, så att raderna går att följa med blicken på breda skärmar.
- Saknad data: "–" och visuellt dold text "data saknas".

### Temperatur och torrt puder (`WeatherNote`, gemensamt)

```
Normalt −8 °C · ❄ Oftast torrt puder      ← ranking, Bästa period-rader
Normalt −8 °C · Oftast blötare snö
```

- Ett komplement till chansen, aldrig huvudmått: står alltid **sist** i raden, i `--font-size-sm` och `--color-text-muted`, och påverkar inte sorteringen.
- `components/WeatherNote.tsx`: temperatur (`white-space: nowrap`) och ordet för pudret, med en punkt (`aria-hidden`) emellan. Saknas temperaturen visas bara ordet; saknas båda ritas inget.
- **Torrt puder** är den enda markeringen: `Snowflake` (lucide, `aria-hidden`, 1em, `strokeWidth 1.75`), `--color-text` och `--font-weight-medium` i stället för muted. Betydelsen bärs av ordet, flingan och vikten är förstärkning (ingen ny färg). Blandat och blötare har ingen ikon.
- **Rankingen:** mobil en egen rad sist i kortet. Från 48rem en andra rad i raden (grid-ytan `weather` spänner över stapel, nivå och nysnö), i höjd med land och region.
- **Bästa period:** sist i varje rad (mobil egen rad, från 40rem under nivån).
- **Avläsningen (tooltip):** efter nysnön, temperaturen och ordet på var sin rad utan punkt (avläsningen är bara 16rem bred).
- **Tabellen:** en kolumn per ort, "Temperatur och puder". "−8 °C" och efter den ordet i `--font-size-xs` (torrt i `--color-text`, halvfet, med flinga). Under 40rem står ordet på raden under och cellerna har `--space-2` i sidopadding. Med jämförelse under 40rem: korta rubriker ("Puder", "Nysnö", "Temp.", långa formen visuellt dold), "−8°", tabellen i `--font-size-xs`, cellpadding `--space-1` och ingen flinga, så att sju kolumner ryms på 360 px. `.week-table-scroll` har `position: relative` så att visuellt dold text inte breddar sidan.
- Kontrast: bara befintliga färgpar (`--color-text`/`--color-text-muted` mot surface, bg och highlight), se tokens.css. Inga nya tokens.

### Chansnivåer (gemensamt)

- Fyra nivåer från `CHANCE_LEVELS` i core. Färg via `data-chance="<id>"`, som sätter `--chance-color` (global.css). Tokens `--color-chance-mycket-goda`, `--color-chance-goda`, `--color-chance-sma`, `--color-chance-nastan-aldrig`, och `--color-chance-none` (streckad kontur, data saknas). Ersätter femstegsskalan `--color-safety-1…5`.
- Ljust läge: `#7c8394` · `#566aa6` · `#26378a` · `#080c26`. Mörkt: `#6b7487` · `#6f88cc` · `#b4c4fa` · `#f5f7ff`. Steget små → goda är minst 2:1 i båda lägena (där flest orter ligger). De andra stegen når inte 2:1, eftersom nivån längst från bakgrunden redan är nära svart/vit och nivån närmast bakgrunden måste klara 3:1 mot highlight. Grå → blå mellan de två lägsta.
- Används av årsstapelns fyllda rutor, diagrammets staplar, kalenderremsan och `.chance-swatch` (liten färgruta framför ordet, `aria-hidden`).
- Ordet står alltid i text bredvid färgen. Färgen är förstärkning.
- `ChanceKey` (`components/`): nivåerna med färgruta, namn och gränser i procent, en `<ul aria-label="Chansnivåer">`.

### Svarsrad och hopfälld del (startsidan)

```
Säkrast puder v.8 (22–28 feb)
Bäst chans v.8: Narvik, Riksgränsen, St. Anton och 4 till  ■ Mycket goda chanser
Chansen bygger på hur många av de senaste 20 vintrarna …
[filter]
■ Mycket goda chanser 45 % eller mer  ■ Goda chanser 30–44 %  ■ Små …  ■ Nästan aldrig under 10 %
En ruta per vinter, fylld om den gav puder. Nysnö: … Så läser du siffrorna
[lista]
┆ ⌄ Visa 9 orter där v.8 nästan aldrig gett puder ┆   ← <details>, streckad kant
```

- **Svarsraden** (`RankingAnswer`): Fraunces `--font-size-lg`, "Bäst chans v.8:" i `--color-text-muted`, namnen halvfeta. Orterna på den bästa nivån i listan, högst 3, sedan "och N till". Nivån som etikett (färgruta + ord, Plex `--font-size-sm`). Når ingen ort "Små chanser": "v.8 har sällan gett puder på någon av orterna." `aria-live="polite"`, så att svaret läses upp när filtret ändras.
- **Teckenförklaringen** (`RankingKey`) står direkt ovanför listan, efter filtren: `ChanceKey` plus en rad om rutorna och nysnön och länken.
- **Hopfälld del:** orter på nivån "Nästan aldrig" (och utan data) läggs i `<details>` under listan, i en egen `<ol start>` så att numren fortsätter. Summary: "Visa N orter där v.8 nästan aldrig gett puder", för intervall med tillägget "någon av veckorna", och "Dölj …" när den är öppen. Egen pil som vrids (form), streckad kant `--color-border-strong`, text `--color-accent`, `--tap-target`. Fälls bara ihop när det finns orter ovanför; annars visas alla.
- **Ingressen med `?v=`** (`home-hero--compact`): höjden följer texten på mobil och är `--hero-height-compact-md` (52svh) från 48rem. Fotobehållaren behåller full höjd och klipps nertill, så beskärningen bakom texten är densamma som kontrasten mättes mot. Avgörs en gång efter hydrering, så ingressen krymper inte när filtren ändras.

### Ortsidan: Bästa period och kalenderremsa

```
BÄSTA PERIOD
Bäst chans v.52 och v.4 (slutet av december och slutet av januari)   ← Fraunces --font-size-xl, tiden muted
Mycket goda chanser under de veckorna, räknat på de senaste 20 vintrarna. Så läser du siffrorna
┌ v.52  21–27 dec   ▮▯▮▮▯…   Mycket goda chanser  puder 9 av 20 vintrar ┐
┌ v.4   25–31 jan   ▮▯▯▮▮…   Mycket goda chanser  puder 9 av 20 vintrar ┐
┃ Din vecka v.8 22–28 feb … (--color-highlight + vänsterkant --color-accent)
Hela säsongen, vecka för vecka
▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇   ← 30 rutor, --calendar-cell-height
40     44     48     52    4   ▲8    12     16
│okt    │nov   │dec   │jan  │feb   │mar   │apr
■ Mycket goda chanser (45 % eller mer): v.52, v.4
■ Goda chanser (30–44 %): v.42, v.48, v.1–2 …
DALSTATION 520 m  TOPP 909 m  MÄTHÖJD 715 m      ← diskret rad, --font-size-sm
```

- Ersätter topp 3-korten. Meningen bygger på `bestPeriods` (högst 2 perioder, i tidsordning). Tomt: "Ingen vecka sticker ut här. Varje vecka har gett puder färre än 10 % av de senaste 20 vintrarna."
- Raderna visar veckorna med datum, årsstapeln i tidsordning (vinterns namn som `title`, vintrarna med puder som dold text) och nivån i ord för hela perioden. Kommer besökaren med `?v=` får veckan en egen rad "Din vecka".
- Remsan: grid med 30 lika kolumner (`minmax(0, 1fr)`, gap `--season-segment-gap`), ryms på 360 px. Veckonummer var fjärde vecka och den valda veckan (fet, ▲), månadsetiketter vid veckan vars torsdag ligger i ny månad. Remsan är `aria-hidden`; listan under (veckorna per nivå i ord) bär informationen. Varje ruta har `title` med vecka, datum, nivå och antal.
- Höjderna är en `<dl>` på en rad under remsan, utan rutor.
- Tabellen ligger i `<details>` "Alla veckor i siffror" (Fraunces `--font-size-lg`, egen pil). Bildtexten finns kvar visuellt dold.

### Tomt läge

```
            ⌕ (SearchX, 2rem, --color-text-muted)
         Inga orter matchar
  Du har inga favoriter än. Tryck på stjärnan
  vid en ort för att spara den.
         [ Visa alla orter ]
```

- I listans plats, centrerat, max `--measure`, padding `--space-7`, kant `--border-width` streckad `--color-border-strong`, `--radius-lg`.
- Rubrik: Fraunces `--font-size-lg`. Text: `--color-text-muted`.
- Varianter: inga favoriter alls (texten ovan), favoriter finns men inte i valt land ("Ingen av dina favoriter ligger i Österrike." + knapp "Visa alla länder").
- Knapp (sekundär): kant `--border-width-strong` `--color-accent`, text `--color-accent`, `--radius-md`, höjd `--tap-target`. Hover: bakgrund `--color-accent`, text `--color-on-accent`.
- Flytta fokus till rubriken (`tabindex="-1"`) bara om läget uppstod genom en egen handling (bocka i favoritfiltret). Annars inget fokusbyte.

### 404

```
━━━━━━━━━ (sidhuvud)
404
Sidan finns inte
Den här sidan står inte i almanackan. Kanske stavades ortnamnet fel?
← Till startsidan       Alla orter: Åre · Sälen · St. Anton · …
```

- "404" i Fraunces `--font-size-2xl` `--color-text-muted`, H1 "Sidan finns inte" Fraunces `--font-size-xl`. Text `--measure`.
- Under: ortlistan som enkla länkar i `--font-size-sm`, grupperad per land (det är ofta det man letade efter). `<title>`: "Sidan finns inte – PuderSäkert".

### Sidfot

```
────────────────────────────────────────────────────────
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Väderdata: Open-Meteo ↗ (CC BY 4.0 ↗), bearbetad: sammanställd per vecka och vinter.
Vintrar 2006/07–2025/26 · Uppdaterad december 2026 · Om datan
PuderSäkert är ett ideellt hobbyprojekt.
```

- Almanackslinjen omvänd (tunn ovanför, tjock under) för att stänga sidan. Padding `--space-6` vertikalt.
- `--font-size-sm`, `--color-text-muted`, `--line-height-body`, `--measure`. Länkar `--color-accent`, understrukna, `ExternalLink` (`aria-hidden`) efter externa länkar.
- Länkar: `https://open-meteo.com/` och `https://creativecommons.org/licenses/by/4.0/`. Säsongsintervallet och datumet hämtas från `meta.json`.

### Länkar och knappar (gemensamt)

- Länk i löptext: `--color-accent`, understruken (`text-underline-offset: 0.15em`). Hover: `--color-accent-hover` och tjockare understrykning. Besökt: samma färg.
- Primärknapp (används sparsamt): `--color-accent` / `--color-on-accent`, `--radius-md`, `--tap-target`, `--font-weight-semibold`. Hover: `--color-accent-hover`.

## Ändringslogg

- **2026-12-04, granskning efter bygget:** synlig ingress med plansch och teckenförklaring på startsidan (ersätter dold H1), taglinen dold på `/`, kompakta ortfakta och topp 3-kort på mobil, diagrammets avläsning under axeln på mobil, tooltip-buggen på desktop rättad (hamnade under diagrammet), "nyår"-etikett, tabell som ryms på 360 px med jämförelse, maxbredd för tabellen. Nya tokens: `--color-plate-ink`, `--color-plate-paper`, `--hero-image-ratio`, `--chart-readout-min`, `--chart-y-axis`, `--table-max`.
- **2026-12-04, plansch integrerad (ersatt samma dag, se nästa rad):** planschen är tryckt på sidan i stället för inklistrad. Ingen kant eller bildtext, kanterna tonas ut med `mask-image`, papperstonen är `--color-bg` i ljust läge och bläcktonen `--color-bg` i mörkt. Mobil: låg remsa 5:2 överst. Desktop: fyller högra kolumnen ut till sidans kant. Bilden är dekorativ (`alt=""`). Ny token `--mask-opaque`, borttagen `--hero-image-ratio-md`.
- **2026-12-04, ingress med helbredd foto:** den tonade planschen ersätts av Hendrik Morkels foto från Tokachi i full färg, kant till kant från skärmens överkant (58svh mobil, 76svh desktop). Sidhuvudet ligger genomskinligt ovanpå på `/`. Mörk text direkt på snön i båda lägena, uppmätt kontrast minst 5,83:1. Överraden borttagen, teckenförklaringen flyttad till rankingens rubrik, rubriken före filtren, ny länk "Se säkraste orterna ↓". Nya tokens: `--color-photo-*`, `--font-size-display`, `--site-header-height`, `--hero-height(-md)`, `--hero-zoom-mobile`, `--hero-text-max`, `--hero-lead-max`. Borttagna: `--color-plate-ink`, `--color-plate-paper`, `--mask-opaque`, `--hero-image-ratio`.

- **2026-12-04, statistiken i klarspråk:** ett ordförråd (se "Ordförråd för statistiken"): "Puder X av N vintrar" och "Typiskt snöfall" i stället för år, säsonger, procent och median. Rankingens ingress är en fråga, teckenförklaringen förklarar rutorna och typiskt snöfall och länkar till nya avsnittet "Så läser du siffrorna" på om-sidan. Rankingen har kolumnrubriker på desktop och etiketter på mobil. Årsstapelns rutor står i tidsordning med vinterns namn som `title`. Diagrammets y-axel i ord (alla/hälften/inga). Ändrad token: `--chart-y-axis` 3.5em → 5em.
- **2026-12-04, snöfallet förtydligat:** "Typiskt snöfall 7 cm" sade inte under vilken tid snön föll. Nu "Normalt 7 cm nysnö under veckan" (under v.8 eller intervallet i rankingen), kolumnrubriken "Nysnö ett normalt år". Tooltipen har snöfallet på egen rad.

- **2026-12-04, chansnivåer och svar först:** fyra chansnivåer i ord från `CHANCE_LEVELS` (ranking, ortsida, tooltip, teckenförklaring, om-sidan), färgen följer nivån. Svarsrad överst i rankingen, "nästan aldrig" hopfällt, rutorna i listan fylls från vänster, datum i veckovalet och rubriken, kolumnrubriken "Nysnö v.8", lägre ingress med `?v=`. Ortsidan: "Bästa period" med kalenderremsa ersätter topp 3, höjderna diskreta, tabellen hopfälld. Standardperiod 20 vintrar. Nya tokens: `--color-chance-*`, `--hero-height-compact-md`, `--calendar-cell-height`. Borttagna: `--color-safety-1…5`, `--color-safety-none`.
- **2026-12-04, hopfällda filter och tydligare nivåer:** under 48rem ligger filtren bakom knappen "Ändra vecka, land och period" med urvalet i klartext (sparar ca 440 px på `/?v=8` vid 360). Chansnivåerna: goda `#32459a` → `#26378a`, mycket goda `#16215e` → `#080c26` (ljust); små `#7590d6` → `#6f88cc`, goda `#a9bbf7` → `#b4c4fa`, mycket goda `#e4eaff` → `#f5f7ff` (mörkt). Små → goda går från 1,63 till 2,01 (ljust) och 1,66 till 2,01 (mörkt). Ortsidans "Bäst chans v.49 och v.1–2" bryts inte längre inne i en period.

- **2026-12-04, temperatur och torrt puder:** "Normalt −8 °C" och ordet för pudret (Oftast torrt puder / Både torrt och blötare snö / Oftast blötare snö, gränser 70 % och 40 %, minst 3 vintrar med puder) i rankingen, Bästa period-raderna, avläsningen och tabellen (ny kolumn "Temperatur och puder"). Teckenförklaringen och om-sidan förklarar temperaturen (median av veckans dygnsmedel, mitt i backen, ERA5-Land nedskalad, modellerad) och torrt puder. Ny komponent `WeatherNote`, logik i `lib/weather.ts`. Tabellen med jämförelse har korta rubriker och xs-text under 40rem. Inga nya tokens.

## Att tänka på i implementationen

- Ladda `tokens.css` först, sedan typsnittens CSS, och sist globala stilar (`body { background: var(--color-bg); color: var(--color-text); font-family: var(--font-body); line-height: var(--line-height-body); }`).
- Nivån räknas alltid med `chanceLevel`/`chanceOf` (lib/chance.ts), som delas av lista, ortsida och diagram.
- SVG-diagrammet läser färger via `fill="var(--color-chance-goda)"` eller klasser, så att mörkt läge följer med utan JS.
- Kontrollera manuellt vid 360/768/1280 px i båda färglägena: radbrytning av landschip, tabellen med jämförelse vid 360, att tooltipen inte går utanför figuren, och tangentbordsflödet filter → lista → stjärna → ortsida → diagram (pilar) → tabell.
