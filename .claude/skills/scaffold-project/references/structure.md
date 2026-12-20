# Referens: projektskelett

Hämta aktuella stabila versioner med `npm view <paket> version`. Skriv aldrig versionsnummer ur minnet.

## Rot

```
.nvmrc                 26
.editorconfig
.gitignore
.env.example
.prettierrc.json       {} (standardinställningar) eller minimala avvikelser
eslint.config.js
tsconfig.base.json
package.json
docker-compose.yml     (om databas)
```

**package.json**
```json
{
  "name": "<projekt>",
  "private": true,
  "type": "module",
  "engines": { "node": ">=26" },
  "workspaces": ["apps/*", "packages/*"],
  "scripts": {
    "dev": "npm run dev --workspaces --if-present",
    "build": "npm run build --workspaces --if-present",
    "typecheck": "npm run typecheck --workspaces --if-present",
    "test": "npm run test --workspaces --if-present",
    "lint": "eslint .",
    "format": "prettier --write .",
    "format:check": "prettier --check .",
    "natt-skift": "bash scripts/natt-skift.sh",
    "samma-skrot": "bash scripts/samma-skrot.sh",
    "check:unicode": "node scripts/check-hidden-unicode.mjs",
    "check:tokens": "node scripts/check-design-tokens.mjs",
    "check": "npm run format:check && npm run check:unicode && npm run check:tokens && npm run typecheck && npm run lint && npm run test"
  }
}
```
Dev-beroenden i roten: `typescript`, `eslint`, `@eslint/js`, `typescript-eslint`, `eslint-plugin-react-hooks`, `eslint-plugin-react-refresh`, `eslint-plugin-jsx-a11y`, `eslint-config-prettier`, `prettier`, `vitest`, `globals`.

**tsconfig.base.json:** `strict`, `noUncheckedIndexedAccess`, `noImplicitOverride`, `exactOptionalPropertyTypes: false` (för mycket friktion), `verbatimModuleSyntax`, `isolatedModules`, `skipLibCheck`, `target: "ES2023"`. `module`/`moduleResolution` sätts per workspace: `NodeNext` för api och shared, `Bundler` för web.

**eslint.config.js** (flat config): `@eslint/js` recommended + `typescript-eslint` recommended (type-checked om prestandan tillåter) + react-hooks + react-refresh + jsx-a11y för `apps/web/**` + `eslint-config-prettier` sist. Regler: `@typescript-eslint/no-explicit-any: "error"`, `no-console: ["error", { allow: ["warn", "error"] }]` för `apps/api/src/**` utom `server.ts`. Ignorera `**/dist`, `**/coverage`, `**/node_modules`.

**.gitignore:** `node_modules`, `dist`, `coverage`, `.env`, `.env.*`, `!.env.example`, `*.log`, `plan/auto-pilot.log`, `plan/nasta-steg.md`, `playwright-report`, `test-results`, `.DS_Store`.

**docker-compose.yml**
```yaml
services:
  mongo:
    image: mongo:8   # kontrollera aktuell major-version
    ports: ["27017:27017"]
    volumes: [mongo-data:/data/db]
    healthcheck:
      test: ["CMD", "mongosh", "--quiet", "--eval", "db.adminCommand('ping')"]
      interval: 10s
      retries: 5
volumes:
  mongo-data:
```

**.env.example**
```
NODE_ENV=development
PORT=3000
MONGODB_URI=mongodb://localhost:27017/<projekt>
CORS_ORIGINS=http://localhost:5173
LOG_LEVEL=info
```

## packages/shared

```
packages/shared/
  package.json        name "@<projekt>/shared", "type": "module", "exports": { ".": "./src/index.ts" },
                      scripts: typecheck, test
  tsconfig.json
  src/index.ts        export * från schemas/
  src/schemas/
    common.ts         ObjectIdSchema, PaginationQuerySchema, ErrorResponseSchema
    <entitet>.ts      Create<X>Schema, Update<X>Schema, <X>Schema (DTO) + export type X = z.infer<…>
```
Beroende: `zod`. Paketet konsumeras som TypeScript-källkod (inget build-steg) via workspaces.

## apps/api (Express 5)

```
apps/api/
  package.json        scripts: dev (tsx watch --env-file-if-exists=.env src/server.ts),
                      build (tsc -p tsconfig.build.json), start (node --env-file-if-exists=.env dist/server.js),
                      typecheck (tsc --noEmit), test (vitest run)
  tsconfig.json
  vitest.config.ts    environment node, setupFiles: ["src/test/setup.ts"]
  src/
    app.ts            createApp(): helmet → cors(allowlist) → express.json({limit}) → pino-http →
                      rateLimit på /api → sameOrigin → routes → notFound → errorHandler
    server.ts         process.on("unhandledRejection"/"uncaughtException") → logger.fatal + exit(1),
                      connectDb() → createApp().listen(config.port) → graceful shutdown (SIGTERM/SIGINT)
    config/env.ts     zod-validerad process.env → exporterar `config` (kraschar vid start om fel)
    config/db.ts      connectDb()/disconnectDb(), mongoose.set("strictQuery", true), mongoose.set("sanitizeFilter", true)
    lib/AppError.ts   class AppError extends Error { status, code, details? }
    lib/logger.ts     pino-instans (pretty i dev, JSON i prod, redact: authorization, cookie, password)
    middleware/validate.ts      validate({ body?, query?, params? }) med zod → 400 med fältfel
    middleware/errorHandler.ts  AppError → { error: { code, message, details } }, annars 500 (ingen läcka i prod)
    middleware/notFound.ts
    middleware/sameOrigin.ts    CSRF-skydd för POST/PUT/PATCH/DELETE: 403 vid Sec-Fetch-Site "cross-site"
                                eller Origin utanför config.corsOrigins (se backend.md), med tester
    modules/health/health.routes.ts   GET /api/health → { ok: true, db: "up" | "down" }
    modules/health/health.test.ts
    migrations/       (skapas vid första migreringen) idempotenta skript, YYYY-MM-DD-<namn>.ts
    test/setup.ts     mongodb-memory-server: starta före alla, töm samlingar efter varje, stoppa efter alla
```
Beroenden: `express`, `mongoose`, `zod`, `helmet`, `cors`, `express-rate-limit`, `pino`, `pino-http`, `@<projekt>/shared`.
Dev: `tsx`, `@types/express`, `@types/cors`, `supertest`, `@types/supertest`, `mongodb-memory-server`, `pino-pretty`.

## apps/web (React + Vite)

Skapa med `npm create vite@latest apps/web -- --template react-ts` och anpassa:

```
apps/web/
  package.json        scripts: dev, build, preview, typecheck (tsc --noEmit -p tsconfig.app.json), test (vitest run)
  vite.config.ts      plugins: [react(), tailwindcss()] (från @tailwindcss/vite),
                      server.proxy: { "/api": "http://localhost:3000" },
                      test: { environment: "jsdom", setupFiles: ["src/test/setup.ts"], css: true }
  index.html          lang-attribut satt
  src/
    main.tsx          QueryClientProvider + RouterProvider
    routes.tsx        createBrowserRouter, lazy()-laddade sidor, errorElement på rot- och varje sidroute
                      (RouteError visar ErrorState med "ladda om" och loggar felet)
    lib/api.ts        fetch-wrapper: credentials "include", JSON, kastar ApiError med code/message vid !ok
    lib/queryClient.ts  QueryClient med rimliga defaults (staleTime 30 s, retry 1, ingen retry på 4xx)
    styles/index.css    @import "tailwindcss"; @import "./tokens.css"; @import "./theme.css"; @import "./global.css";
                        importeras i main.tsx
    styles/tokens.css   alla designvärden som --ds-variabler (färger, typskala, vikter, spacing, radier,
                        skuggor, easing, fokusring) + mörkt läge om relevant
    styles/theme.css    @theme inline som pekar på tokens (se nedan)
    styles/global.css   @layer base: html { font-family: var(--ds-font-sans); color/bakgrund från tokens },
                        :focus-visible. Preflight är reset, men utan tema faller den tillbaka på eget typsnitt
    components/ui/      Button, Input, Field (label + fel), Spinner/Skeleton, EmptyState, ErrorState
    features/           (tom vid start)
    pages/NotFoundPage.tsx
    test/setup.ts       import "@testing-library/jest-dom/vitest"; cleanup efter varje test
    test/render.tsx     renderWithProviders() (QueryClient + MemoryRouter)
    App.test.tsx        appen renderar startsidan
```
Beroenden: `react`, `react-dom`, `react-router`, `@tanstack/react-query`, `zod`, `@<projekt>/shared`.
Dev: `@testing-library/react`, `@testing-library/jest-dom`, `@testing-library/user-event`, `jsdom`, `@vitejs/plugin-react`, `tailwindcss`, `@tailwindcss/vite`.

**tokens.css och theme.css** (se "Styling" i `frontend.md`). Tokens heter `--ds-…`, och theme.css mappar dem till Tailwinds namnrymder. Utgå från spacing-steg i multiplar av 4 px, så att `p-4` blir 16 px som vanligt i Tailwind.

```css
/* tokens.css */
:root {
  --ds-color-bg: …;  --ds-color-surface: …;  --ds-color-text: …;  --ds-color-text-muted: …;
  --ds-color-border: …;  --ds-color-accent: …;  --ds-color-accent-text: …;  --ds-color-danger: …;
  --ds-space-0: 0px;  --ds-space-1: 4px;  --ds-space-2: 8px;  --ds-space-3: 12px;  --ds-space-4: 16px;
  --ds-space-6: 24px;  --ds-space-8: 32px;  --ds-space-12: 48px;  --ds-space-16: 64px;
  --ds-text-sm: 0.875rem;  --ds-text-base: 1rem;  --ds-text-lg: 1.25rem;  --ds-text-xl: 1.75rem;
  --ds-font-sans: system-ui, sans-serif;  --ds-font-weight-normal: 400;  --ds-font-weight-medium: 500;
  --ds-radius-sm: 6px;  --ds-radius-md: 10px;  --ds-radius-lg: 16px;  --ds-radius-full: 9999px;
  --ds-shadow-sm: …;  --ds-ease-out: cubic-bezier(0.2, 0, 0, 1);
}
@media (prefers-color-scheme: dark) { :root { --ds-color-bg: …; /* bara färger */ } }

/* theme.css */
@theme inline {
  --*: initial;
  --breakpoint-sm: 40rem;  --breakpoint-md: 48rem;  --breakpoint-lg: 64rem;  --breakpoint-xl: 80rem;
  --color-bg: var(--ds-color-bg);  --color-surface: var(--ds-color-surface);  /* … en rad per färg */
  --spacing-0: var(--ds-space-0);  --spacing-1: var(--ds-space-1);  /* … en rad per steg */
  --text-sm: var(--ds-text-sm);  /* … */
  --font-sans: var(--ds-font-sans);
  --font-weight-normal: var(--ds-font-weight-normal);  --font-weight-medium: var(--ds-font-weight-medium);
  --radius-sm: var(--ds-radius-sm);  /* … */
  --shadow-sm: var(--ds-shadow-sm);
  --ease-out: var(--ds-ease-out);
}
```
Verifiera att `npm run check:tokens` och `npm run build` går igenom, och att `bg-red-500` **inte** genererar någon CSS (standardpaletten är avstängd).

## apps/site (Astro, bara om projektet har publika sidor)

Skapa med `npm create astro@latest apps/site -- --template minimal --typescript strict --no-install --no-git` och anpassa enligt `website.md`:

```
apps/site/
  package.json        scripts: dev, build (astro build), preview, typecheck (astro check), test (vitest run om det finns logik)
  astro.config.mjs    site: "<produktionsadress>", integrations: [sitemap(), react()] (react bara om öar behövs),
                      vite.plugins: [tailwindcss()]
  public/robots.txt   Sitemap: <produktionsadress>/sitemap-index.xml
  src/layouts/Base.astro   <html lang>, title, description, canonical, Open Graph, typsnitt, tokens
  src/pages/index.astro, src/pages/404.astro
```
Delar projektet tokens med `apps/web`: flytta `tokens.css` och `theme.css` till `packages/ui/styles/` och importera dem från båda.

## docs/drift.md

Mallen följer med från samma-skrot. Fyll i det som är känt (lokalt, miljövariabler) och låt resten stå kvar tills projektet ska ut.

## E2E (valfritt, när det första kritiska flödet finns)

`npm init playwright@latest` i roten → `e2e/`, script `"e2e": "playwright test"`. Kör mot `vite preview` + api med testdatabas. Bara 1–5 kritiska flöden. Varje flöde har också en axe-kontroll med `@axe-core/playwright` (se `testing.md`). Avkommentera `e2e`-jobbet i `.github/workflows/ci.yml` i samma commit som det första testet.

## Auth (när projektet har inloggning)

Sessioner i databasen, inte JWT. En session kan då ogiltigförklaras direkt, vilket JWT i cookie inte kan.

```
apps/api/src/modules/auth/
  auth.routes.ts        POST /api/auth/register, /login, /logout, /password-reset/request,
                        /password-reset/confirm, /verify-email; GET /api/auth/me
  auth.service.ts       hash/verify med @node-rs/argon2, skapar och tar bort sessioner
  session.model.ts      { tokenHash, userId, expiresAt (TTL-index), createdAt, userAgent }
  token.model.ts        { tokenHash, userId, purpose: "reset" | "verify", expiresAt (TTL-index), usedAt }
  requireAuth.ts        middleware: läser cookien, slår upp sessionen via hash, sätter req.user, annars 401
  auth.test.ts
```

- **Cookie:** `sid`, httpOnly, Secure (utom lokalt), `SameSite=Lax`, `Path=/`, livslängd 30 dagar (glidande). Värdet är 32 slumpmässiga byte (`crypto.randomBytes`). I databasen sparas bara SHA-256-hashen.
- **Inloggning:** samma felmeddelande oavsett om e-posten finns. Strängare rate limit (t.ex. 5 per 15 minuter per IP och e-post). Ny session vid varje inloggning.
- **Utloggning:** sessionen raderas i databasen och cookien rensas. Byte av lösenord raderar användarens alla andra sessioner.
- **Återställning:** `request` svarar alltid 204 (avslöjar inte om kontot finns), skapar en engångstoken som gäller 1 timme och skickar en länk. `confirm` kontrollerar hash, utgång och `usedAt`, sätter nytt lösenord och markerar token som använd.
- **E-postverifiering:** samma tokenmodell med `purpose: "verify"` och längre giltighet (24 timmar).
- **E-post** skickas via en tjänst bakom ett litet gränssnitt (`lib/mailer.ts`) som loggar i stället för att skicka i utveckling och tester.
- **Tester:** registrering, fel lösenord, rate limit, utloggning ogiltigförklarar, återställning en gång, utgången token, annan användares resurs ger 403/404.
- **Web:** `useMe()` med TanStack Query, en `RequireAuth`-route som skickar till inloggning, och utloggning som rensar query-cachen.

## Mönster: backendmodul `modules/<x>/`

```ts
// <x>.routes.ts
const router = Router();
router.get("/", validate({ query: ListXQuerySchema }), controller.list);
router.post("/", requireAuth, validate({ body: CreateXSchema }), controller.create);
export default router;

// <x>.controller.ts – tunn
export async function create(req: Request, res: Response) {
  const x = await service.createX(req.user.id, req.body);
  res.status(201).json(x);
}

// <x>.service.ts – affärslogik, behörighet, DTO-mappning
export async function createX(userId: string, input: CreateX): Promise<XDto> { … }
```

## Mönster: frontend-feature `features/<x>/`

```ts
// queries.ts
export const xKeys = { all: ["x"] as const, detail: (id: string) => [...xKeys.all, id] as const };
export function useX(id: string) { return useQuery({ queryKey: xKeys.detail(id), queryFn: () => api.getX(id) }); }
export function useCreateX() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: api.createX, onSuccess: () => qc.invalidateQueries({ queryKey: xKeys.all }) });
}
```
Sidkomponenten hanterar `isPending` → Skeleton, `isError` → ErrorState med "försök igen", tom lista → EmptyState.
