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
- Varje route har ett `errorElement`, så att ett fel i en vy visar ett begripligt felmeddelande med "ladda om" i stället för en vit sida. Felet loggas (och skickas till felövervakningen när en sådan finns).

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

## Designriktning

Varje projekt med gränssnitt har ett avsnitt "Designriktning" i `CLAUDE.md`. Det är briefen för allt visuellt: `tokens.css`, `ui-designer`, `/frontend-design` och `/polish-ui` utgår från det. Fälten:

- **Karaktär:** två eller tre konkreta ord, som `lugn, exakt, lite varm` eller `snabb, teknisk, lekfull`. Ren, modern, stilren, minimal och premium räknas inte, eftersom de beskriver varje mall.
- **Värld:** platsen eller materialet produkten hör hemma i, som papper och bläck för en anteckningsapp eller instrument och nattskift för ett övervakningsverktyg. Världen ger neutralernas ton, accentfärgen och typsnitten.
- **Höjdpunkter:** en eller två platser där vyn får rik färg och detalj, valda ur det produkten visar. Allt annat är lugnt.
- **Signatur:** en liten detalj som bara den här produkten har och som används konsekvent. En, inte fem.
- **Varumärke:** logga, färg eller typsnitt som ska följas, eller "inget". En lila-till-blå gradient, gnistor och glöd räknas inte som varumärke om inte användaren säger det.
- **Ljust/mörkt och täthet:** ljust, mörkt eller båda, och kompakt (verktyg, mycket data) eller luftigt (läsning, konsument).
- **Avvikelser från standardvalen** (valfritt): vilka standardval nedan riktningen medvetet bryter, och varför. Till exempel "display-typsnitt i vikt 700 för rubriker" eller "två accentfärger, en per huvudområde".

Saknas avsnittet, föreslå en riktning (härledd från vad produkten gör, för vem och var den används) och be användaren bekräfta den innan tokens skapas. `/grill-me` gör det i samband med idén.

## Alltid

Det här gäller oavsett riktning:

- Tillgänglighet enligt ovan, och kontrast uträknad från tokens.
- **Text:** rubriker säger vad produkten gör och för vem. Inga utropstecken, inga hälsningsrubriker ("Välkommen tillbaka! 👋"), inga hypeord (sömlös, superladda, magisk, AI-driven) och inga påståenden som inte går att belägga. Etiketter och knappar är korta och utan punkt, och en handling heter samma sak genom hela flödet ("Publicera" → "Publicerad"). En förändring säger vad den jämförs med ("+12 % mot förra månaden"). Exempeldata ser verklig ut.
- **Ikoner:** en ikonuppsättning (projektets, annars `lucide-react`) med en storlek och en linjebredd. Inga emoji som ikoner eller som dekoration i etiketter.
- **Ytor:** ingen gradienttext, inga färgade glöd- eller skuggeffekter, inga dekorativa färgfläckar eller blobbar bakom innehållet, och inga dekorativa bilder som blanka klot, nebulosor, glödande rutnät eller robotar. Visa produkten i stället.
- **Rörelse:** inget som loopar utan anledning (`animate-pulse` på något som inte är live), ingen `transition-all` och ingen `hover:scale` på kort. Animera `transform`, `opacity` och färger, aldrig layoutegenskaper. Högst en orkestrerad inträdesrörelse per vy, inte en per sektion.
- **Spacing:** alla avstånd kommer från tokens. Lika saker har lika mått, och avståndet inom en grupp är mindre än mellan grupper.
- **Siffror** har `tabular-nums` och ett enda format.

## Standardval

Det här gäller när Designriktningen inte säger något annat. Det är en lugn grund, inte ett utseende som alla projekt ska ha. Bryter riktningen ett standardval, skriv det under "Avvikelser från standardvalen" så att granskarna vet att det är avsiktligt.

- **Färg:** en neutral skala tonad mot världen och en accentfärg som används sparsamt (primär handling, markering, den siffra som spelar roll). Ytor i appar och dashboards förblir neutrala, och färgen bärs av innehållet. Inga gradienter mellan kulörer på ytor. Ramar är diskreta hårlinjer.
- **Typografi:** ett typsnitt för gränssnittet som passar karaktären, plus högst ett till (för rubriker eller siffror). Några få steg ur typskalan. I gränssnittstext skapas hierarki med storlek och färg, med vikterna 400 och 500 och 600 sparsamt. Meningsversal, inte VERSALA etiketter med spärrning.
- **Detaljer:** inre radie = yttre radie minus utfyllnaden emellan. Allt är inte pills. Inga "Nytt ✨"- eller "PRO"-märken som produkten inte behöver. Statistikkort har en etikett, en siffra och en förändring. Ett diagram har en accentfärg, på det som spelar roll.
- **Spacing:** 4 px-rutnätet.

Saknar en vy egen karaktär trots att reglerna följs: `/polish-ui`. Ska något nytt byggas från grunden: `/frontend-design`.

## Prestanda och säkerhet

- Koddela per route (`lazy()` + `Suspense`).
- Endast `VITE_`-variabler exponeras för klienten, och de är **publika**. Lägg aldrig hemligheter i frontend.
- Rendera aldrig användarinnehåll med `dangerouslySetInnerHTML` utan sanering (DOMPurify).
- Autentisering via httpOnly-cookies från backend. Spara inga tokens i localStorage.
- Ska appen kunna installeras på mobilen: gör den till en PWA (manifest, ikoner, `theme-color`) i stället för en separat app, om inte `CLAUDE.md` säger annat. En service worker läggs bara till med ett tydligt syfte (offline), eftersom den gör uppdateringar svårare.
