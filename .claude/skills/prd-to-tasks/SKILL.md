---
name: prd-to-tasks
description: Dela upp plan/prd.md i små, ordnade, testbara uppgifter i plan/tasks.md som en agent kan göra en i taget. Används efter /write-prd och innan implementation eller auto-piloten.
---

# PRD → uppgifter

Läs `plan/prd.md`, `.claude/rules/standard/general.md` och den befintliga koden. Skriv sedan `plan/tasks.md`.

## Principer

- **Vertikala skivor.** Varje uppgift levererar något som fungerar hela vägen för *en* sak (t.ex. schema i shared + modell + service + route + test för "skapa recept"). Gör inte "alla modeller" och sedan "alla routes".
- **Lagom stora.** Ska gå att göra i en session: ett fåtal filer och ett fåtal tester. Hellre för små än för stora.
- **Beroendeordning.** Grund först: skelett (om det saknas), delade scheman, databas och auth. Därefter backend före den frontend som använder den.
- **Verifierbar.** Varje uppgift har ett "Klart när" som kan kontrolleras med tester och `npm run check`. Koppla till acceptanskriterierna i PRD:n.
- **Område.** Märk varje uppgift med område så att rätt expertagent kan användas: `[backend]`, `[frontend]`, `[db]`, `[ui]`, `[devops]`, `[fullstack]`.
- **Riskabla uppgifter** (auth, betalning, personuppgifter) får raden `- Säkerhetsgranskning: ja`.

## Format

```md
# Uppgifter: <feature>

- [ ] **T1 [backend]: <kort titel>**
  - Gör: <vad, vilka moduler och filer>
  - Klart när: <testbart kriterium> (AC: 1, 2)
- [ ] **T2 [frontend]: …**
```

## Avslut

- Visa listan och be om OK innan du sparar, om användaren är närvarande.
- Se till att `plan/progress.md` finns (skapa den med rubriken `# Framsteg` om den saknas).
- Påminn om nästa steg: `git checkout -b feat/<namn>`, sedan `/implement-task` eller `./scripts/auto-pilot.sh 1`.
