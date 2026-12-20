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
  styles/               tokens.css (alla designvärden), theme.css (Tailwind-mappning), global.css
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

## Styling: Tailwind v4 och tokens

`styles/tokens.css` är den enda källan till designvärden: färger, spacing, typskala, vikter, radier, skuggor och easing. Tailwind får värdena via `styles/theme.css`.

- **`tokens.css`** innehåller bara CSS-variabler med prefixet `--ds-` (`--ds-color-bg`, `--ds-space-4`, `--ds-radius-md`) på `:root`, plus mörkt läge eller andra teman som skriver över samma variabler. Prefixet hindrar namnkrockar med Tailwinds egna variabler.
- **`theme.css`** innehåller ett `@theme inline`-block som börjar med `--*: initial;`, vilket stänger av Tailwinds standardpalett och skalor. Därefter pekar varje rad på en token: `--color-bg: var(--ds-color-bg);`, `--spacing-4: var(--ds-space-4);`. Brytpunkterna (`--breakpoint-md: 48rem;`) är det enda undantaget, eftersom media queries inte kan läsa variabler. `inline` gör att klasserna läser token där de används, så att mörkt läge fungerar.
- **Inga godtyckliga värden:** inga `p-[13px]`, `bg-[#f0f]`, `bg-(--x)`, `[mask-type:luminance]`, `max-[600px]:` eller `/[0.37]`. Saknas ett värde läggs det till i `tokens.css` och mappas i `theme.css`. Variantväljare som `data-[state=open]:`, `aria-[expanded=true]:`, `has-[…]:` och `[&>li]:` är tillåtna, eftersom de väljer element och inte är värden.
- `npm run check:tokens` (`scripts/check-design-tokens.mjs`) stoppar godtyckliga värden och `@theme`-rader som inte pekar på en token. Det ingår i `npm run check`.
- Behöver en rad verkligen ett godtyckligt värde, till exempel en exakt höjd som en tredjepartskomponent kräver, frågar du användaren först. Rader som får det markeras med `/* tokens-ok: <skäl> */`. Färg, spacing, storlek, radie, skugga, typsnitt och brytpunkter är aldrig sådana undantag.
- Inga `style={{ … }}` med designvärden, och inga egna CSS-filer med hårdkodade färger eller mått. Använd klasser ur temat. Komponentvarianter görs med en liten map från variant till klasser, eller med `cva` om projektet redan har det.
- Tailwind genererar ingenting för en klass som inte finns i temat, och säger inte till. Kontrollera i `theme.css` att klassen du skriver har en token.

## Design och tillgänglighet

- Följ designtokens enligt ovan. Inga hårdkodade färger eller pixelvärden utanför `tokens.css`.
- Semantisk HTML först: `button` för handlingar, `a` för navigering, rubriker i ordning, `label` kopplade till fält.
- Allt ska gå att använda med tangentbord, med synlig fokusmarkering. Dialoger fångar fokus och stängs med Esc.
- Kontrast minst WCAG 2.2 AA. Bilder har `alt`. Ikonknappar har `aria-label`.
- Mobil först. Testa vid 360 px, 768 px och 1280 px.
- Respektera `prefers-reduced-motion` och `prefers-color-scheme` om temat stöder det.

## Undvik generisk AI-design

Gränssnitt som ser maskingenererade ut har samma kännetecken. Undvik dem från början. `/polish-ui` städar en vy som redan har dem.

- **Färg:** en neutral skala och en accentfärg som används sparsamt (primär handling, markering, den siffra som spelar roll). Inga gradienter mellan kulörer på ytor, ingen gradienttext, inga färgade glöd- eller skuggeffekter och inga dekorativa färgfläckar bakom innehållet. Ramar är diskreta hårlinjer.
- **Spacing:** alla avstånd ligger på 4 px-rutnätet och tas från tokens. Lika saker har lika mått. Avståndet inom en grupp är mindre än mellan grupper. Inga engångsvärden som `mt-[13px]`.
- **Ikoner:** en ikonuppsättning (projektets, annars lucide) med en storlek och en linjebredd. Ikoner har textens färg. Inga emoji som ikoner eller som dekoration i etiketter.
- **Typografi:** några få steg ur typskalan och vikterna 400 och 500, med 600 sparsamt. Hierarki skapas med storlek och färg, inte med fetstil. Meningsversal, inte VERSALA etiketter med spärrning. Siffror har `tabular-nums` och ett enda format.
- **Text:** rubriker säger vad produkten gör och för vem. Inga utropstecken, inga hälsningsrubriker ("Välkommen tillbaka! 👋"), inga hypeord (sömlös, superladda, magisk, AI-driven) och inga påståenden som inte går att belägga. Etiketter och knappar är korta och utan punkt. En förändring säger vad den jämförs med ("+12 % mot förra månaden"). Exempeldata ser verklig ut.
- **Detaljer:** inre radie = yttre radie minus utfyllnaden emellan. Allt är inte pills. Inga "Nytt ✨"- eller "PRO"-märken som produkten inte behöver. Statistikkort har en etikett, en siffra och en förändring, utan dekorativa minidiagram. Ett diagram har en accentfärg, på det som spelar roll.
- **Rörelse:** inget som loopar utan anledning (`animate-pulse` på något som inte är live), ingen `transition-all` och ingen `hover:scale` på kort. Animera `transform`, `opacity` och färger, aldrig layoutegenskaper.
- **Bilder:** ingen dekorativ fyllnad som blanka klot, nebulosor, glödande rutnät eller robotar. Visa produkten i stället.

## Prestanda och säkerhet

- Koddela per route (`lazy()` + `Suspense`).
- Endast `VITE_`-variabler exponeras för klienten, och de är **publika**. Lägg aldrig hemligheter i frontend.
- Rendera aldrig användarinnehåll med `dangerouslySetInnerHTML` utan sanering (DOMPurify).
- Autentisering via httpOnly-cookies från backend. Spara inga tokens i localStorage.
