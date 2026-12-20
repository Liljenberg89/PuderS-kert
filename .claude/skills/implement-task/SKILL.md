---
name: implement-task
description: Implementera nästa (eller en angiven) uppgift från plan/tasks.md med test först, verifiera med npm run check och committa. Används både manuellt och av scripts/auto-pilot.sh.
argument-hint: "[uppgifts-id, t.ex. T3]"
---

# Implementera en uppgift

Uppgift att göra: $ARGUMENTS (om tomt: den första ej avbockade i `plan/tasks.md`).

## Steg

1. **Läs läget.** `plan/prd.md`, `plan/tasks.md`, `plan/progress.md` och `git status`.
   - Står `main`/`master` som branch? Stoppa och be om en feature-branch (i auto-piloten kontrollerar skriptet detta).
   - Finns ocommittade ändringar? Då avbröts förra försöket. Utgå från dem och slutför uppgiften i stället för att börja om.
2. **Gör bara en uppgift.** Ingen "medan jag ändå är här"-refaktorering. Notera sådant i `progress.md` i stället.
3. **Läs reglerna för området:** `.claude/rules/standard/backend.md`, `frontend.md` och `testing.md` efter vad uppgiften rör. Följ befintliga mönster i liknande moduler eller features.
4. **Test först.** Skriv tester för "Klart när". Kör dem och se dem fallera av rätt anledning.
5. **Implementera** det minsta som får testerna gröna och följer standarden.
6. **Verifiera.** Kör `npm run check`. Fixa tills allt är grönt. Försvaga, skippa eller ta aldrig bort tester, och stäng inte av lint-regler eller använd `any` för att bli grön.
7. **Säkerhet.** Har uppgiften raden `Säkerhetsgranskning: ja`, eller rör den auth, behörighet, betalning eller personuppgifter? Då krävs en oberoende granskning, inte en självgranskning:
   - **Interaktivt:** låt projektets säkerhetsgranskare läsa ändringarna innan commit. Det är den agent som `CLAUDE.md`:s avsnitt "Agenter" pekar ut, annars `security`. Rätta fynden eller skriv i `progress.md` varför de inte rättas.
   - **I auto-piloten** (utan människa): **påbörja inte** uppgiften. Skriv `## BLOCKERAD` i `progress.md` med texten "Uppgift Tn kräver säkerhetsgranskning och görs interaktivt" och avsluta med `<BLOCKERAD>`.
8. **Dokumentera.**
   - Bocka av uppgiften i `plan/tasks.md`.
   - Lägg till 1–3 rader i `plan/progress.md`: vad som gjordes, beslut som togs, och allt nästa uppgift behöver veta.
   - Nya miljövariabler → `.env.example`.
9. **Committa.** `git add` på berörda filer (inte `git add -A` i blindo). Följ projektets commit-format och språk enligt `CLAUDE.md`, annars Conventional Commits, t.ex. `feat(recipes): add create endpoint with validation`. Pusha inte.

## Nya beroenden

Allt som laddas ner passerar npm-vakten (`.claude/hooks/guard-npm.mjs`):

1. Välj paket och **exakt version** (`npm view <paket> version time --json`). Motivera valet: underhåll, storlek, alternativ.
2. Låt `security`-agenten göra en **beroendegranskning** av `<paket>@<version>` (se dess agentfil). Agenten ser inte konversationen, så skriv i uppdraget `SYFTE:` (vad paketet ska lösa och vilken uppgift det hör till), `ANVÄNDS I:` (workspace och filer, och om det är `-D`) och `ALTERNATIV:` (vad du övervägt och varför det inte räcker). Utan syfte avvisar agenten, och utan dess `GODKÄND`-rad nekar vakten installationen.
3. Kör `npm install <paket>@<version>` (med `-D` för utvecklingsberoenden, `-w <workspace>` vid behov). Paket på `.claude/trusted-packages.json` som uppfyller vaktens krav installeras direkt. Övriga visas för användaren med en sammanfattning, och användaren godkänner. Det som godkänts en gång frågas inte om igen i sessionen.
4. Installera det som redan står i lockfilen med `npm ci`. Det godkänns automatiskt när `package.json` och `package-lock.json` är committade. `npm update` nekas: uppdatera ett paket i taget som ovan.

I auto-piloten kan ingen svara på frågan i steg 3. Nekar vakten (eller frågar den, vilket blir ett nej i loopen)? Skriv `## BLOCKERAD` i `progress.md` med vaktens sammanfattning och din motivering, i stället för att gå runt det (t.ex. genom att skriva om paketets funktionalitet själv). Ändra aldrig listan över betrodda paket.

## Om något fallerar

Fallerar ett test, bygget eller `npm run check` på ett sätt du inte direkt förstår: följ `/root-cause` (`.claude/skills/root-cause/SKILL.md`). Hitta grundorsaken innan du ändrar något, och sluta efter tre misslyckade fixar.

Har uppgiften ändrat något som syns? Kör `/check-ui` på de berörda sidorna innan commit. I auto-piloten går det inte (loopen startar ingen server), så skriv i stället i `progress.md` vilka sidor som behöver `/check-ui` innan granskningen.

## Om du kör fast

Lyckas du inte få `npm run check` grönt efter `/root-cause`, eller är uppgiften oklar eller motsägelsefull:
- Committa **inte** trasig kod.
- Skriv i `plan/progress.md` under rubriken `## BLOCKERAD`: vad som är fel, vad du försökt och vad som behövs för att gå vidare.
- Avsluta med exakt `<BLOCKERAD>` sist i svaret.

## Signaler till loopen

Är alla uppgifter i `plan/tasks.md` avbockade efter din commit? Avsluta med exakt `<KLAR>` ensam på svarets sista rad. Annars: skriv inte taggen alls, inte ens för att säga att den inte gäller.
