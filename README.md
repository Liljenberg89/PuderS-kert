# PuderSäkert

Vilken vecka ger oftast puder? PuderSäkert visar, ort för ort, hur ofta varje vecka under säsongen har gett minst en puderdag de senaste 5, 10 eller 20 vintrarna. Sajten täcker 40 skidorter i Sverige, Norge, Österrike, Frankrike, Schweiz och Italien.

- **Startsidan:** välj vecka (eller intervall), land och period, och få orterna rankade efter pudersäkerhet ("8 av 10 år").
- **Ortsidan:** de säkraste veckorna, ett diagram över hela säsongen, jämförelse med en annan ort och en tabell.
- **Favoriter** sparas i webbläsaren. Allt annat står i URL:en och går att dela.

## Så fungerar det

Ett dataskript hämtar historiskt snöfall per timme från [Open-Meteo](https://open-meteo.com/) (återanalysen ERA5), räknar ut puderdagar per vecka och säsong och skriver resultatet till `data/`. Webben är en statisk, förrenderad React Router-app utan backend som läser datan vid bygget. Se `docs/adr/` för besluten och `plan/` för krav och design.

| Katalog         | Innehåll                                                       |
| --------------- | -------------------------------------------------------------- |
| `apps/web`      | webben (React Router v8, förrenderad)                          |
| `packages/core` | domänlogik, ortlistan och zod-scheman                          |
| `scripts/data`  | hämtning från Open-Meteo, validering, aggregering, kalibrering |
| `data/`         | genererade veckoaggregat, committade                           |

## Kom igång

Kräver Node.js enligt `.nvmrc`.

```bash
npm install
npm run dev      # http://localhost:5173
npm run check    # format, typecheck, lint och test
npm run build    # statisk sajt i apps/web/build/client
npm run e2e      # Playwright mot bygget
```

Datan uppdateras en gång per år med `npm run data:build`. Se `CLAUDE.md`.

## Data och licens

Väderdata från [Open-Meteo](https://open-meteo.com/), licens [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), bearbetad till veckoaggregat. Innehåller modifierad Copernicus Climate Change Service-information. Datan är modellerad och lämpar sig för att jämföra veckor och orter, inte som exakta snömått.
