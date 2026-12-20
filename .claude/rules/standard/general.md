# Projektstandard: allmänt

> Hanteras centralt i `samma-skrot` och skrivs över vid uppdatering. Ändra inte här.
> Projektspecifika regler och avvikelser hör hemma i `CLAUDE.md` i projektets rot.
> Detaljregler laddas automatiskt när du läser filer i respektive område:
> `backend.md` (api/server), `frontend.md` (web/client), `testing.md` (tester). Läs dem uttryckligen innan du **skapar** filer i ett område du inte läst i.

**Företräde:** säger projektets `CLAUDE.md` (eller `docs/`-beslut som den hänvisar till) något annat än standarden, om struktur, verktyg, språk, arbetssätt eller granskare, så gäller projektets regel. Standarden är grundnivån, inte ett tak. Fråga om något är oklart, och gissa inte.

## Stack

| Område   | Val |
|----------|-----|
| Runtime  | Node.js 26 LTS (`.nvmrc`), ES modules (`"type": "module"`) |
| Frontend | React + Vite + TypeScript, React Router, TanStack Query för serverdata, Tailwind CSS v4 med designvärden från `tokens.css` |
| Backend  | Express 5 + TypeScript |
| Databas  | MongoDB via Mongoose |
| Delat    | zod-scheman och typer i `packages/shared` |
| Test     | Vitest, React Testing Library, Supertest, mongodb-memory-server, Playwright (E2E för kritiska flöden) |
| Kvalitet | `tsc --noEmit` (strict), ESLint (flat config) eller oxlint, Prettier, kontroll av dolda Unicode-tecken och av godtyckliga designvärden |
| Monorepo | npm workspaces |

Avvikelser är tillåtna men ska stå i `CLAUDE.md` och motiveras i en ADR (`docs/adr/`).

## Struktur

```
apps/web/        React-app. Organiseras per feature: src/features/<feature>/
apps/api/        Express-API. Organiseras per modul: src/modules/<modul>/
packages/shared/ zod-scheman + härledda typer, delas av web och api
docs/adr/        arkitekturbeslut (ADR)
plan/            prd.md, tasks.md, progress.md, prompt.md
scripts/         auto-pilot.sh m.m.
```

Organisera efter **feature/modul**, inte efter filtyp. Kod som bara en feature använder bor i den featuren.

## Principer

- **Enkelt före smart.** Inga abstraktioner "för framtiden". Tre liknande rader är bättre än fel abstraktion.
- **Typsäkerhet hela vägen.** `any` är förbjudet. Använd `unknown` och smalna av. Validera all extern data (HTTP, env, databas-input) med zod vid gränsen.
- **En sanning för kontrakt.** API-in- och utdata definieras som zod-scheman i `packages/shared` och används av både web och api.
- **Små enheter.** En fil har ett ansvar. Funktioner över ca 40 rader är en signal att dela upp.
- **Fel är data.** Förväntade fel hanteras explicit. Oväntade fel kraschar högljutt och loggas, och sväljs aldrig tyst.
- **Inga hemligheter i kod.** Allt hemligt kommer från miljövariabler via validerad config. `.env` läses eller skrivs aldrig av agenten. `.env.example` hålls uppdaterad.
- **Beroenden kostar.** Lägg bara till ett paket om det sparar betydande arbete, är välunderhållet och inte duplicerar något vi redan har. Nämn nya beroenden i commit-meddelandet.

## Kommandon (rotens package.json)

| Kommando            | Gör |
|---------------------|-----|
| `npm run dev`       | startar web och api |
| `npm run typecheck` | `tsc --noEmit` i alla workspaces |
| `npm test`          | Vitest i alla workspaces |
| `npm run lint`      | ESLint eller oxlint |
| `npm run check`     | format + dolda tecken + tokens + typecheck + lint + test. **Måste vara grönt innan commit.** |
| `npm run e2e`       | Playwright (om det finns) |

## Arbetsflöde

1. `/grill-me <idé>`: reda ut idén tills den är tydlig.
2. `/write-prd`: skriv `plan/prd.md`.
3. `/prd-to-tasks`: små vertikala uppgifter i `plan/tasks.md`.
4. `/implement-task` en i taget, eller `./scripts/auto-pilot.sh`.
5. Ser en vy generisk eller AI-genererad ut: `/polish-ui <vy>` innan granskningen.
6. `/review-branch` (och `/security-check` vid känsliga ändringar): granskning innan merge. Har projektets `CLAUDE.md` ett avsnitt "Agenter", gäller de granskare som anges där.
7. Större tekniska beslut: `/write-adr`, eller projektets egen beslutslogg om `CLAUDE.md` anger en sådan.

## Expertagenter (`.claude/agents/`)

Delegera till rätt expert när uppgiften tydligt hör till ett område. Har projektets `CLAUDE.md` ett avsnitt "Agenter"? Det gäller **före** den allmänna regeln här: de granskare som listas där som obligatoriska för en viss typ av ändring körs alltid innan en PR öppnas, oavsett vad tabellen nedan föreslår. Projektet kan också ha valt bort någon av agenterna nedan eller ha egna granskare i stället. Se `CLAUDE.md` och använd de agenter som faktiskt finns.

| Agent | Använd för |
|-------|-----------|
| `architect` | design av nya features, datamodell och API-kontrakt innan kod skrivs (läser bara) |
| `backend` | Express-moduler, services, validering, felhantering |
| `database` | Mongoose-scheman, index, queries, migreringar, prestanda |
| `frontend` | React-komponenter, hooks, routing, TanStack Query, formulär |
| `ui-designer` | layout, visuell hierarki, designtokens, tillgänglighet, responsivitet (läser bara när den körs som granskare) |
| `security` | säkerhetsgranskning av auth, input, data och beroenden (läser bara) |
| `test-writer` | tester och testtäckning (rör inte produktionskod) |
| `devops` | CI, Docker, miljöer och secrets, byggen, deploy-konfiguration och beroendeuppdateringar |
| `reviewer` | slutgranskning av en branch mot PRD och standard (läser bara) |
| `agent-granskare` | granskning av agenterna i `.claude/agents/` när en skapas eller ändras (läser bara) |

## Git

- En branch per feature: `feat/<namn>`, `fix/<namn>`. Arbeta aldrig direkt på `main`.
- En commit per avklarad uppgift. Språk och format enligt `CLAUDE.md`. Om inget anges gäller Conventional Commits: `feat(scope): …`, `fix:`, `test:`, `refactor:`, `chore:`, `docs:`.
- Commita bara när `npm run check` är grönt. Pusha bara när användaren bett om det (push kräver alltid godkännande, och agenten i loopen kan aldrig pusha – i borta-läget, `auto-pilot.sh --borta`, pushar skriptet självt efter egna kontroller). Merga aldrig.
