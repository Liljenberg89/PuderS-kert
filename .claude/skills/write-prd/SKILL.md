---
name: write-prd
description: Skriv eller uppdatera plan/prd.md utifrån besluten i konversationen (oftast efter /grill-me). Används när användaren vill dokumentera vad som ska byggas.
argument-hint: "[feature-namn]"
---

# Write PRD

Skriv `plan/prd.md` utifrån det som bestämts i konversationen. **Hitta inte på krav.** Saknas något viktigt, fråga först (en fråga i taget).

Om `plan/prd.md` redan beskriver en annan, oavslutad feature: fråga om den ska ersättas. Avslutade PRD:er arkiveras som `plan/archive/<datum>-<feature>/` tillsammans med deras `tasks.md` och `progress.md`.

## Mall

```md
# <Featurens namn>

Status: utkast | godkänd · Datum: <YYYY-MM-DD>

## Problem
Vem har problemet och varför spelar det roll? (2–4 meningar)

## Mål
- Mätbara när det går.

## Utanför scope
- …

## Användarberättelser
1. Som <roll> vill jag <göra något> så att <nytta>.

## Datamodell
Entiteter, fält och typer, obligatoriskt, relationer, index som behövs.

## Behörighet
| Roll | Läsa | Skapa | Ändra | Radera |

## API
| Metod | Sökväg | Request | Response | Fel |
Namnge zod-scheman som ska finnas i packages/shared.

## UI
Vyer, flöden och tillstånd (laddar, tomt, fel, klart). Mobilbeteende.

## Kantfall och regler
- …

## Icke-funktionella krav
Prestanda, säkerhet, personuppgifter, tillgänglighet. Bara det som är relevant.

## Acceptanskriterier
- [ ] Testbara påståenden. Varje kriterium ska kunna bli ett test.

## Öppna frågor
- …
```

## Designriktning

Bestämdes en designriktning i konversationen (oftast i slutet av `/grill-me`), skriv in den i `CLAUDE.md` under avsnittet "Designriktning", inte i PRD:n. Den gäller hela projektet och ska finnas kvar när PRD:n arkiveras. Saknar `CLAUDE.md` avsnittet, lägg till det före "Domänbegrepp". Ändra inte andra delar av `CLAUDE.md`. Ersätter den nya riktningen en befintlig, fråga först.

## Regler

- Följ `.claude/rules/standard/` om inget annat uttryckligen beslutats. Avvikelser skrivs in och föreslås som ADR (`/write-adr`).
- Är PRD:n stor (fler än ca 15 acceptanskriterier)? Föreslå att dela upp den i flera leveranser.
- Avsluta med att föreslå `/prd-to-tasks`. Har du ändrat `CLAUDE.md`, säg det.
