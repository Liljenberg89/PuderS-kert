# PuderSäkert

**Vilken vecka ger oftast puder?** PuderSäkert visar för 40 skidorter i Sverige, Norge, Österrike, Frankrike, Schweiz och Italien hur ofta varje vecka under säsongen har gett puder de senaste 5, 10 eller 20 vintrarna.

Sajten är byggd för en skidåkare som planerar en resa och vill veta var och när chansen för puder är störst.

![Startsidan: Vilken vecka ger oftast puder?](docs/images/startsida.jpg)

## Vad sajten visar

**Startsidan**

- Välj vecka eller period, land och antal vintrar. Svaret står överst, till exempel "Bäst chans v.8: Lech-Zürs, St. Anton och Verbier".
- Orterna rankas efter chansen för puder, i fyra nivåer:

  | Nivå                | Andel vintrar med minst en puderdag |
  | ------------------- | ----------------------------------- |
  | Mycket goda chanser | 45 % eller mer                      |
  | Goda chanser        | 30–44 %                             |
  | Små chanser         | 10–29 %                             |
  | Nästan aldrig       | under 10 %                          |

- Varje ort visar också hur mycket nysnö som brukar falla, vilken temperatur det brukar vara och om pudret oftast är torrt eller blötare.

![Orterna rankade efter chansen för puder vecka 8, med nysnö, temperatur och torrt puder](docs/images/ranking.jpg)

**Ortsidan**

- **Bästa period:** de veckor som oftast ger puder, med datum. En sammanhängande period går före en enstaka vecka.
- **Säsongen:** en kalenderremsa över hela säsongen och ett diagram vecka för vecka.
- **Jämförelse** med en annan ort, och en tabell med alla siffror.

![Ortsidan för St. Anton: bästa period och säsongen vecka för vecka](docs/images/ortsida.jpg)

![Diagrammet vecka för vecka, St. Anton jämfört med Zermatt](docs/images/diagram.jpg)

**Övrigt**

- **Favoriter** sparas i webbläsaren.
- **Länkar går att dela:** valen står i URL:en.
- **Om datan:** en egen sida förklarar hur siffrorna räknas och vad de inte säger.
- **Mobil och mörkt läge:** sajten är byggd för mobilen först och följer systemets ljusa eller mörka läge.

<p>
  <img src="docs/images/mobil.jpg" alt="Rankingen på mobil" width="300">
  <img src="docs/images/mobil-mork.jpg" alt="Ortsidan för Åre på mobil i mörkt läge" width="300">
</p>

> Skärmbilderna är tagna med förhandsdata. Temperaturerna är tillfälliga tills den fulla hämtningen är klar.

## Så räknas det

- **Puderdag:** ett dygn med minst den kalibrerade gränsen i cm nysnö under 24 timmar i följd, där minst hälften föll samma dygn. Dygnen räknas i ortens lokala tid.
- **Torrt puder:** en puderdag där snön föll vid högst −5 °C i snitt.
- **Mäthöjd:** mitt emellan dalstation och topp. Snöfall och temperatur gäller den höjden.
- **Säsong:** vecka 40 till vecka 17. Bara avslutade säsonger räknas.
- **Datan är modellerad, inte uppmätt.**
  - Snöfallet kommer från ERA5 (rutor på ungefär 25–30 km) och temperaturen från ERA5-Land (ungefär 9 km).
  - Datan duger för att jämföra veckor och orter med varandra, inte som exakta snömått för en viss backe.

Besluten bakom detta står i [`docs/adr/`](docs/adr/). Krav och design finns i [`plan/`](plan/).

## Hur det är byggt

Ett dataskript hämtar historiskt väder per timme från [Open-Meteo](https://open-meteo.com/) och räknar fram veckoaggregat per ort och säsong. Resultatet sparas i `data/` och committas.

Webben är en statisk, förrenderad React Router-app utan backend och databas. Den läser datan vid bygget och gör inga anrop under körning ([ADR 0001](docs/adr/0001-statisk-sajt-med-forberaknad-data.md)).

| Katalog         | Innehåll                                                                      |
| --------------- | ----------------------------------------------------------------------------- |
| `apps/web`      | webben: React 19, React Router v8 (förrenderad), Vite                         |
| `packages/core` | domänlogik: puderdagar, mått, chansnivåer, ortlistan och zod-scheman          |
| `scripts/data`  | hämtning från Open-Meteo med cache och kvotbudget, validering och aggregering |
| `data/`         | genererade veckoaggregat, en fil per ort plus `meta.json`                     |
| `docs/adr/`     | arkitekturbeslut                                                              |
| `plan/`         | PRD, uppgifter, framsteg och visuell identitet                                |

## Kom igång

Kräver Node.js enligt `.nvmrc`.

```bash
npm install
npm run dev      # http://localhost:5173
npm run check    # dolda tecken, format, typecheck, lint och test (Vitest)
npm run build    # statisk sajt i apps/web/build/client, kontrolleras efter bygget
npm run e2e      # Playwright mot bygget: tillgänglighet (axe), tangentbord, 360 px
```

## Uppdatera datan

```bash
npm run data:build -- --dry-run      # plan och vikt, utan nätverk
npm run data:build                   # hämta (cachas i .cache/) och bygg data/
npm run data:build -- --report-only  # kalibreringsrapporten för gränsen
```

- **Första hämtningen tar ungefär 2 dygn** på grund av Open-Meteos dygnskvot. Kör kommandot igen tills det slutar med exit 0. Exit 2 betyder att kvoten är slut för dygnet.
- **Den årliga uppdateringen** med en ny säsong ryms inom ett dygn.
- **Detaljerna** om modell, tidszon, anrop och kvot står i [ADR 0002](docs/adr/0002-open-meteo-hamtning.md).

## Status

Version 2 är under arbete på branchen `feat/v2-grund`.

- **Klart:** webben, domänlogiken och dataskriptet.
- **Kvar:**
  - Den fulla hämtningen pågår. Snöfall och temperatur hämtas för alla 40 orter och 20 säsonger.
  - Gränsen för puderdag ska låsas utifrån kalibreringsrapporten.
  - `data/` ska committas.
  - Hosting.

## Data och licens

- **Väderdata** kommer från [Open-Meteo](https://open-meteo.com/) under licensen [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) och är bearbetad till veckoaggregat. Den innehåller modifierad information från Copernicus Climate Change Service.
- **Fotot på startsidan** är taget av Hendrik Morkel och publicerat på Unsplash under Unsplash License. Se [`apps/web/public/IMAGE-CREDITS.md`](apps/web/public/IMAGE-CREDITS.md).
