---
name: root-cause
description: Felsök systematiskt innan du rättar något. Används vid varje bugg, fallerande test, byggfel eller oväntat beteende, och särskilt när en första fix inte fungerade. Hitta grundorsaken, bevisa den med ett fallerande test och rätta en sak i taget.
argument-hint: "[felet, testet eller beteendet]"
---

# Felsök

Problem: $ARGUMENTS

**Ingen fix utan grundorsak.** En fix som tar bort symptomet döljer felet och skapar nya. Att gissa sig fram tar längre tid än att ta reda på varför, även när det känns bråttom och även när felet verkar enkelt.

## 1. Hitta grundorsaken

Gör det här innan du föreslår någon ändring.

1. **Läs felet ordentligt.** Hela stacktracen, radnummer, felkoder och varningar före felet. Svaret står ofta där.
2. **Återskapa det.** Exakta steg, varje gång. Går det inte att återskapa: samla mer information, gissa inte.
3. **Vad har ändrats?** `git diff`, `git log --oneline -10`, nya beroenden, ändrad config eller miljövariabler. Fungerade det på `main`?
4. **Samla bevis över gränserna.** Går felet genom flera lager (web → api → service → databas, eller CI → bygge → test)? Logga vad som går in och ut vid varje gräns, kör en gång och se **var** det går fel innan du gräver i ett lager. Ta bort loggningen efteråt.
5. **Spåra bakåt.** Uppstår felet djupt ner? Fråga vad som anropade koden och med vilket värde, och fortsätt uppåt tills du hittar var det felaktiga värdet kommer ifrån. Rätta där, inte där det small.

## 2. Jämför med något som fungerar

- Hitta liknande kod i projektet som fungerar (en annan modul, en annan feature, samma mönster i `scaffold-project/references/structure.md`).
- Lista **varje** skillnad, även de som "inte kan spela roll".
- Följer koden ett biblioteks mönster? Läs dokumentationen för versionen i `package.json` i stället för att lita på minnet.

## 3. En hypotes i taget

1. Skriv hypotesen: "Jag tror att X orsakar felet, eftersom Y."
2. Pröva den med den minsta möjliga ändringen. En variabel i taget.
3. Stämde den inte? Ta bort ändringen och formulera en ny hypotes. Bygg aldrig nya fixar ovanpå en som inte fungerade.
4. Förstår du inte något? Säg det, och ta reda på det. Låtsas inte.

## 4. Rätta

1. **Ett fallerande test först**, som återskapar felet på rätt nivå enligt `testing.md`. Se det fallera av rätt anledning.
2. **En ändring** som tar bort grundorsaken. Ingen "medan jag ändå är här"-refaktorering.
3. **Verifiera:** testet går igenom, `npm run check` är grönt, och felet är borta på det sätt det först visade sig.
4. **Försvar på djupet** när det är rimligt: validera också vid gränsen där det felaktiga värdet kom in (zod-schemat, config), så att samma sorts fel inte kan uppstå igen.

## Tre försök, sedan stopp

Räkna dina försök. Har tre fixar misslyckats, eller visar varje fix ett nytt problem på ett annat ställe, är det troligen mönstret eller arkitekturen som är fel, inte detaljen. Försök inte en fjärde gång.

- **Interaktivt:** beskriv vad du provat och vad det visade, och diskutera med användaren innan du fortsätter.
- **I auto-piloten:** skriv `## BLOCKERAD` i `plan/progress.md` med hypoteserna, vad varje försök visade och var du tror att problemet sitter. Avsluta enligt `/implement-task`. Committa inte halva fixar.

## Varningstecken

Tänker du något av det här, gå tillbaka till steg 1:

- "Snabbfix nu, jag undersöker sedan."
- "Jag ändrar X och ser om det fungerar."
- "Jag ändrar flera saker och kör testerna."
- "Jag hoppar över testet och kollar för hand."
- "Det är nog X." (utan bevis)
- "Ett försök till." (efter två misslyckade)

## Flaky tester

Ett test som ibland går igenom och ibland inte har nästan alltid en tidsgissning eller delat tillstånd:

- Byt `setTimeout`, `sleep` och fasta väntetider mot att vänta på villkoret du bryr dig om: `findBy*` och `waitFor` i web, `expect.poll` eller Playwrights `toBeVisible`/`toHaveURL` i E2E.
- Kör testet ensamt och i sin fil. Går det igenom ensamt men inte tillsammans med andra, läcker tillstånd mellan testerna: data som inte töms, mockar som inte återställs, eller tid som inte återställs.

## Ingen grundorsak?

Visar en grundlig undersökning att felet verkligen beror på miljön, tidpunkten eller en extern tjänst: dokumentera vad du undersökt, hantera det rimligt (försök igen, timeout, begripligt felmeddelande) och lägg till loggning så att det går att följa upp. Det är sällsynt. Oftast betyder "ingen grundorsak" att undersökningen inte är klar.

## Rapportera

- Grundorsaken i en eller två meningar, med `fil:rad`.
- Hur den bevisades (testet).
- Fixen, och eventuellt försvar på djupet.
- Det som fortfarande är oklart.

---

Bygger på `systematic-debugging` i [obra/superpowers](https://github.com/obra/superpowers) av Jesse Vincent, licensierad under MIT (se LICENSE.txt). Översatt, förkortad och anpassad till standardens tester, kommandon och loop.
