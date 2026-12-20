---
paths:
  - "**/*.test.ts"
  - "**/*.test.tsx"
  - "**/test/**"
  - "e2e/**"
---

# Teststandard

## Vad testas var

| Nivå | Verktyg | Täcker |
|------|---------|--------|
| Enhet | Vitest | ren logik i services, utils och zod-scheman |
| Integration (api) | Vitest + Supertest + mongodb-memory-server | HTTP-anrop mot `createApp()` hela vägen till databasen |
| Komponent (web) | Vitest + React Testing Library | komponenter och sidor ur användarens perspektiv, med mockat nätverk |
| E2E | Playwright + `@axe-core/playwright` | 1–5 affärskritiska flöden (t.ex. registrera, logga in, kärnfunktionen), med en axe-kontroll i varje |

Tyngdpunkt på **integrationstester** i api och **komponenttester** i web. De ger mest trygghet per test.

## Regler

- Testa **beteende** via publika gränssnitt, inte implementation. Ett test ska överleva en refaktorering.
- I web: hitta element som en användare gör (`getByRole`, `getByLabelText`, `getByText`), inte via testid eller klassnamn i första hand. Interagera med `userEvent`.
- Mocka bara gränser: nätverk (MSW eller mockad fetch i web), tid, slump. Mocka inte Mongoose. Använd mongodb-memory-server.
- Varje test är oberoende: egen data, och databasen töms mellan tester.
- Namn beskriver beteendet: `it("returnerar 404 när receptet inte finns")`.
- Täck: lyckat fall, valideringsfel, behörighet (annan användares resurs), kantfall från PRD:n.
- En bugfix börjar med ett test som fallerar.
- Varje E2E-flöde kör `new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze()` på sina viktigaste sidor och kräver noll fynd. Undantag skrivs med skäl i testet.
- Ett test som fallerar oväntat eller är flaky felsöks enligt `/root-cause`, inte genom att lägga till väntetider.
- **Försvaga aldrig** ett test, `skip`:a eller ta bort det för att bli grön. Är testet fel, förklara varför i commit-meddelandet.
