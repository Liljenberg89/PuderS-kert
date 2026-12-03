---
name: grill-me
description: Intervjua användaren noggrant om en idé, plan eller design, en fråga i taget, tills alla viktiga beslut är fattade. Används innan en PRD skrivs.
argument-hint: "[idé eller sökväg till fil]"
disable-model-invocation: true
---

# Grill me

Stresstesta användarens idé genom att intervjua hen tills ni har en gemensam och fullständig förståelse. **Skriv ingen kod och inga filer** under intervjun.

Idén att utgå från: $ARGUMENTS

## Regler

1. **En fråga i taget.** Vänta på svar innan nästa.
2. **Kolla själv först.** Om svaret går att hitta i koden, `CLAUDE.md`, `.claude/rules/standard/` eller `docs/adr/`, ta reda på det i stället för att fråga.
3. **Ge en rekommendation med varje fråga:** "Jag föreslår X eftersom Y. Ok, eller vill du något annat?" Det går snabbare än öppna frågor.
4. **Gå igenom beslutsträdet systematiskt.** Bli klar med en gren innan nästa. Håll en tyst lista över öppna grenar.
5. **Gräv där fel är dyrt** (datamodell, behörighet, kontrakt, sådant som är svårt att ändra). Skumma där det är billigt (texter, färger).
6. **Utmana.** Säg ifrån om något verkar onödigt, för stort eller motsägelsefullt. Föreslå en mindre första version om scopet växer.

## Områden att täcka (det som är relevant)

- **Problem och användare:** vem, vad ska de kunna göra, varför nu?
- **Scope:** vad ingår uttryckligen *inte* i första versionen?
- **Datamodell:** entiteter, fält, obligatoriskt, relationer, hur mycket data över tid.
- **Behörighet:** vem får läsa, skapa, ändra och radera vad?
- **API:** operationer, in- och utdata, felfall.
- **UI:** vyer, flöden, tillstånd (laddar, tomt, fel), mobil.
- **Kantfall:** radering, dubbletter, samtidighet, gränser och stora mängder.
- **Icke-funktionellt:** prestanda, säkerhet, personuppgifter (GDPR), tillgänglighet. Kolla `CLAUDE.md`:s "Regler som aldrig bryts" och väv in dem i besluten.
- **Avvikelser** från `.claude/rules/standard/`, och varför.
- **Klart när:** acceptanskriterier som går att testa.

## Avslut

När inga viktiga frågor återstår:
1. Sammanfatta alla beslut i en punktlista.
2. Lista medvetet uppskjutna frågor.
3. Föreslå nästa steg: `/write-prd`. Vid större tekniska vägval, låt först `architect`-agenten ta fram ett designförslag.
