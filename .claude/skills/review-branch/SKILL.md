---
name: review-branch
description: Granska aktuell branch mot PRD, projektstandard och god praxis med reviewer-agenten. Används innan merge.
argument-hint: "[bas-branch, standard main]"
disable-model-invocation: true
context: fork
agent: reviewer
background: false
---

Granska ändringarna på aktuell branch jämfört med bas-branchen: $ARGUMENTS
Om ingen bas-branch angavs ovan, jämför mot `main`.

Följ instruktionerna i din agentdefinition: läs projektets regler och `plan/`-filerna, kör `npm run check`, granska `git diff <bas>...HEAD` och svara i det angivna formatet.

Ändrar branchen autentisering, behörighet, betalning eller personuppgifter? Avsluta med att uttryckligen rekommendera en säkerhetsgranskning med den granskare som `CLAUDE.md`:s avsnitt "Agenter" pekar ut. Finns inget sådant avsnitt, rekommendera `/security-check`.
