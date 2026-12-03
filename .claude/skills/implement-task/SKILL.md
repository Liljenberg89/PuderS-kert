---
name: implement-task
description: Implementera nästa (eller en angiven) uppgift från plan/tasks.md med test först, verifiera med npm run check och committa. Används både manuellt och av scripts/ralph.sh.
argument-hint: "[uppgifts-id, t.ex. T3]"
---

# Implementera en uppgift

Uppgift att göra: $ARGUMENTS (om tomt: den första ej avbockade i `plan/tasks.md`).

## Steg

1. **Läs läget.** `plan/prd.md`, `plan/tasks.md`, `plan/progress.md` och `git status`.
   - Står `main`/`master` som branch? Stoppa och be om en feature-branch (i ralph-loopen kontrollerar skriptet detta).
   - Finns ocommittade ändringar? Då avbröts förra försöket. Utgå från dem och slutför uppgiften i stället för att börja om.
2. **Gör bara en uppgift.** Ingen "medan jag ändå är här"-refaktorering. Notera sådant i `progress.md` i stället.
3. **Läs reglerna för området:** `.claude/rules/standard/backend.md`, `frontend.md` och `testing.md` efter vad uppgiften rör. Följ befintliga mönster i liknande moduler eller features.
4. **Test först.** Skriv tester för "Klart när". Kör dem och se dem fallera av rätt anledning.
5. **Implementera** det minsta som får testerna gröna och följer standarden.
6. **Verifiera.** Kör `npm run check`. Fixa tills allt är grönt. Försvaga, skippa eller ta aldrig bort tester, och stäng inte av lint-regler eller använd `any` för att bli grön.
7. **Säkerhet.** Har uppgiften raden `Säkerhetsgranskning: ja`, eller rör den auth, behörighet, betalning eller personuppgifter? Då krävs en oberoende granskning, inte en självgranskning:
   - **Interaktivt:** låt projektets säkerhetsgranskare läsa ändringarna innan commit. Det är den agent som `CLAUDE.md`:s avsnitt "Agenter" pekar ut, annars `security`. Rätta fynden eller skriv i `progress.md` varför de inte rättas.
   - **I ralph-loopen** (utan människa): **påbörja inte** uppgiften. Skriv `## BLOCKERAD` i `progress.md` med texten "Uppgift Tn kräver säkerhetsgranskning och görs interaktivt" och avsluta med `<BLOCKERAD>`.
8. **Dokumentera.**
   - Bocka av uppgiften i `plan/tasks.md`.
   - Lägg till 1–3 rader i `plan/progress.md`: vad som gjordes, beslut som togs, och allt nästa uppgift behöver veta.
   - Nya miljövariabler → `.env.example`.
9. **Committa.** `git add` på berörda filer (inte `git add -A` i blindo). Följ projektets commit-format och språk enligt `CLAUDE.md`, annars Conventional Commits, t.ex. `feat(recipes): add create endpoint with validation`. Pusha inte.

## Nya beroenden

Behövs ett nytt npm-paket? Interaktivt: fråga användaren och motivera valet (underhåll, storlek, alternativ). I ralph-loopen nekas `npm install` medvetet. Skriv då `## BLOCKERAD` med paketnamn och motivering i stället för att gå runt det (t.ex. genom att skriva om paketets funktionalitet själv).

## Om du kör fast

Lyckas du inte få `npm run check` grönt efter rimliga försök, eller är uppgiften oklar eller motsägelsefull:
- Committa **inte** trasig kod.
- Skriv i `plan/progress.md` under rubriken `## BLOCKERAD`: vad som är fel, vad du försökt och vad som behövs för att gå vidare.
- Avsluta med exakt `<BLOCKERAD>` sist i svaret.

## Signaler till loopen

Är alla uppgifter i `plan/tasks.md` avbockade efter din commit? Avsluta med exakt `<KLAR>` sist i svaret.
