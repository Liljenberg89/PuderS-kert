---
name: write-adr
description: Dokumentera ett arkitektur- eller teknikbeslut som en ADR i docs/adr/. Används när ett beslut är svårt att ändra senare, avviker från standarden, eller när användaren ber om att dokumentera ett beslut.
argument-hint: "[beslutets titel]"
---

# Skriv en ADR (Architecture Decision Record)

Beslut: $ARGUMENTS

1. Läs `docs/adr/` för att hitta nästa nummer (`NNNN`, fyra siffror) och undvika dubbletter. Ersätter beslutet en tidigare ADR? Uppdatera den gamlas status till `Ersatt av NNNN`.
2. Saknas kontext eller alternativ i konversationen, fråga (en fråga i taget). Hitta inte på skäl.
3. Skriv `docs/adr/NNNN-<kebab-titel>.md`:

```md
# NNNN. <Titel>

- Status: föreslagen | accepterad | ersatt av NNNN
- Datum: <YYYY-MM-DD>

## Kontext
Vilket problem eller vilken kraft driver beslutet? Vilka begränsningar finns?

## Beslut
Vad vi gör, i aktiv form: "Vi använder …"

## Alternativ som övervägdes
- **A** – för / emot
- **B** – för / emot

## Konsekvenser
Vad blir lättare, vad blir svårare, vad måste vi nu leva med eller följa upp?
```

4. Lägg till en rad i tabellen i `docs/adr/README.md`.
5. Avviker beslutet från `.claude/rules/standard/`? Lägg till en rad under "Avvikelser från standarden" i `CLAUDE.md` med länk till ADR:en.

Håll den kort: en ADR ska gå att läsa på två minuter.
