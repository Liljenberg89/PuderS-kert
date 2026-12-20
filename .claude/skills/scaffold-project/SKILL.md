---
name: scaffold-project
description: Sätt upp grundstrukturen för ett nytt projekt enligt standarden (npm workspaces med React+Vite och Tailwind v4, Express 5, delat zod-paket, Vitest, ESLint, Prettier, Docker Compose för MongoDB). Används när projektet är tomt eller saknar standardstrukturen.
disable-model-invocation: true
---

# Scaffold project

Skapa projektets skelett enligt `.claude/rules/standard/`. Fråga först (en fråga i taget, bara det som inte redan är sagt):

1. Projektets namn (npm-scope, t.ex. `@recept`)?
2. Behövs både frontend och backend, eller bara en av dem? Finns publika sidor som ska hittas på Google (då `apps/site` med Astro enligt `website.md`)?
3. Behövs databas (MongoDB)? Behövs inloggning eller betalning från start?
4. Finns regler som aldrig får brytas i det här projektet, utöver standarden (t.ex. kring personuppgifter, betalning eller säkerhet)? Annars skriv "Inga utöver standarden".

## Steg

1. Läs [references/structure.md](references/structure.md) för exakta filer, innehåll och mönster.
2. Kontrollera Node-versionen (`node -v`). Den ska matcha `.nvmrc`. Säg till om den inte gör det.
3. Hämta **aktuella** versioner (`npm view <paket> version`) i stället för att skriva versionsnummer ur minnet.
4. Skapa bara de delar som behövs. Ingen `apps/api` om det inte finns någon backend.
5. `npm install` och verifiera att `npm run check` och `npm run build` går igenom, med ett exempeltest per workspace.
6. Om backend finns: `docker compose up -d` och verifiera `GET /api/health` (om Docker finns på datorn, annars beskriv hur).
7. Fyll i `CLAUDE.md`:
   - "Vad det är", stack-avvikelser, domänbegrepp och kommandon.
   - "Regler som aldrig bryts": svaret på fråga 4, eller "Inga utöver standarden".
   - "Agenter": föreslå granskare utifrån svaren ovan, t.ex. `security` finns med om projektet har inloggning eller betalning, `ui-designer` om det finns ett UI. Visa förslaget och fråga om det stämmer innan du skriver in det.
8. Skriv `docs/adr/0001-projektets-grundstack.md` med `/write-adr` (kort: standardstacken plus eventuella avvikelser).
9. Första commit: `chore: scaffold project`.

Skriv inte över filer som redan finns utan att fråga. Finns `package.json` redan (t.ex. från `nytt-repo`), lägg till det som saknas och behåll skripten `samma-skrot` och `natt-skift`. Rapportera vad som skapats och eventuella manuella steg (t.ex. skapa `.env` från `.env.example`).
