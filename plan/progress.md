# Framsteg

<!-- Agenten lägger till 1–3 rader per avklarad uppgift. Det här är minnet mellan loopvarven. -->

## T1: Spara gamla versionen som v1-legacy (2026-12-03)

- De pågående v1-ändringarna committades på `main` (d0bfb52) och taggades `v1-legacy` (annoterad tagg). `docs/remake-plan`, som innehåller claude-standard och planen, mergades in i `main` (66eeff3).
- Arbetet med v2 sker på `feat/v2-grund`. Varken `main` eller taggen är pushade.

## T2: Workspaces-skelett med verktyg (2026-12-03)

- Rot-`package.json` (`type: module`) med workspaces. Bara `packages/core` listas än. `apps/web` och `scripts/data` läggs till i workspaces när de skapas (T8, T14), eftersom npm inte vill ha sökvägar som inte finns.
- `typescript` är låst till `~6.0`, eftersom `typescript-eslint` 8.74 kräver TS < 6.1. Gamla `backend/` använder TS 7 men är utanför workspaces.
- Konfiguration: `tsconfig.base.json` (strict, `noUncheckedIndexedAccess`, Bundler-resolution, noEmit), flat `eslint.config.js`, Prettier med `endOfLine: auto` (git konverterar till CRLF på Windows), och `vitest.config.ts` med `projects: ["packages/*"]`. Paket under `scripts/` och `apps/` läggs till i `projects` när de skapas.
- `backend/`, `frontend/`, `data/`, `.cache/` och `.claude/` är undantagna från lint och format. CI kör `npm ci` + `npm run check` i roten.
- `npx --no <verktyg>` fungerar inte här: det skriver bara ut npm-versionen. Använd npm-skript eller `./node_modules/.bin/`.
