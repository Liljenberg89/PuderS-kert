---
name: security-check
description: Säkerhetsgranska aktuell branch (eller angivet område) med security-agenten. Används före merge av ändringar som rör auth, input, data, hemligheter eller beroenden, och före release.
argument-hint: "[bas-branch eller område, t.ex. main eller apps/api/src/modules/auth]"
disable-model-invocation: true
context: fork
agent: security
background: false
---

Gör en säkerhetsgranskning.

Omfång: $ARGUMENTS
- Om det ser ut som en branch (t.ex. `main`): granska `git diff <branch>...HEAD`.
- Om det är en sökväg: granska koden där och det den anropar.
- Om inget angavs: granska `git diff main...HEAD`.

Följ checklistan och svarsformatet i din agentdefinition. Kör också `npm audit --omit=dev` och bedöm resultatet.
