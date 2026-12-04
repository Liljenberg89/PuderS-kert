---
paths:
  - "apps/web/**"
  - "client/**"
  - "web/**"
  - "frontend/**"
---

# Frontendstandard (React + Vite + TypeScript)

## Struktur

```
apps/web/src/
  features/<feature>/
    api.ts              anrop mot backend, typade med shared-typer
    queries.ts          TanStack Query-hooks: useRecipes(), useCreateRecipe() …
    components/         presentationskomponenter för featuren
    <Feature>Page.tsx   kopplar ihop queries och komponenter (route-nivå)
  components/ui/        delade, generiska UI-komponenter (Button, Input, Dialog …)
  lib/                  api-klient, hjälpfunktioner
  styles/               designtokens (CSS custom properties) och globala stilar
  routes.tsx            routing
```

## Komponenter

- Funktionella komponenter och hooks. Props typas med en `interface <Namn>Props`.
- **Presentationskomponenter** tar data via props och är rena. **Sidkomponenter** hämtar data och hanterar tillstånd.
- En komponent per fil, namngiven som filen. Named exports.
- Undvik `useEffect` för att härleda data. Räkna ut det i render. `useEffect` är för synk mot externa system.
- Varje vy hanterar alla tillstånd: **laddar, tomt, fel, klart**.

## Data och tillstånd

- **Serverdata** hanteras med TanStack Query, inte `useEffect` + `useState`. Query keys samlas per feature (`recipeKeys.all`, `recipeKeys.detail(id)`).
- Mutationer invaliderar berörda queries. Optimistiska uppdateringar bara där det märkbart förbättrar upplevelsen.
- **UI-tillstånd** hålls lokalt (`useState`/`useReducer`). Lyft det bara så högt som behövs. Använd Context för få, sällan ändrade värden (tema, inloggad användare), inte som global store.
- **URL-tillstånd**: filter, sortering, paginering och valda flikar ligger i URL:en (search params) så att de går att länka och laddas om.
- Formulär: kontrollerade komponenter. Validera med samma zod-schema som backend. Visa fel vid fältet.

## Design och tillgänglighet

- Följ designtokens i `styles/tokens.css` (färg, typografi, spacing, radie, skugga). Inga hårdkodade färger eller pixelvärden utanför tokens.
- Semantisk HTML först: `button` för handlingar, `a` för navigering, rubriker i ordning, `label` kopplade till fält.
- Allt ska gå att använda med tangentbord, med synlig fokusmarkering. Dialoger fångar fokus och stängs med Esc.
- Kontrast minst WCAG 2.2 AA. Bilder har `alt`. Ikonknappar har `aria-label`.
- Mobil först. Testa vid 360 px, 768 px och 1280 px.
- Respektera `prefers-reduced-motion` och `prefers-color-scheme` om temat stöder det.

## Prestanda och säkerhet

- Koddela per route (`lazy()` + `Suspense`).
- Endast `VITE_`-variabler exponeras för klienten, och de är **publika**. Lägg aldrig hemligheter i frontend.
- Rendera aldrig användarinnehåll med `dangerouslySetInnerHTML` utan sanering (DOMPurify).
- Autentisering via httpOnly-cookies från backend. Spara inga tokens i localStorage.
