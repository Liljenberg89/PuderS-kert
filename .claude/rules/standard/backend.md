---
paths:
  - "apps/api/**"
  - "server/**"
  - "api/**"
  - "backend/**"
  - "packages/shared/**"
  - "shared/**"
---

# Backendstandard (Express 5 + Mongoose)

## Modulstruktur

```
apps/api/src/modules/<modul>/
  <modul>.routes.ts       URL + middleware → controller. Ingen logik.
  <modul>.controller.ts   läser validerad input, anropar service, formar svar. Ingen affärslogik.
  <modul>.service.ts      affärslogik. Känner inte till req/res. Tar och returnerar vanliga objekt.
  <modul>.model.ts        Mongoose-schema och modell.
  <modul>.test.ts         integrationstester via Supertest mot createApp().
```

`app.ts` exporterar `createApp()` (testbar utan att lyssna). `server.ts` ansluter databasen, startar servern och hanterar nedstängning.

## API-konventioner

- Alla routes under `/api`. Resurser i plural: `GET /api/recipes/:id`.
- Statuskoder: 200 (ok), 201 (skapad, med resursen i svaret), 204 (raderad), 400 (valideringsfel), 401 (ej inloggad), 403 (saknar behörighet), 404, 409 (konflikt), 422 (affärsregel bryts), 500.
- Enhetligt felformat: `{ "error": { "code": "NOT_FOUND", "message": "…", "details"?: … } }`.
- Listor pagineras alltid: `?limit=` (max 100, standard 20) + `?cursor=` eller `?page=`. Svar: `{ items, nextCursor }` eller `{ items, total, page }`.
- Returnera aldrig Mongoose-dokument direkt. Mappa till ett DTO som matchar shared-schemat (inget `__v`, `_id` → `id`, inga interna fält som lösenordshash).

## Validering och fel

- All input (body, query, params) valideras med zod-scheman från `packages/shared` via `validate()`-middleware innan controllern.
- Kasta `AppError(status, code, message)` för förväntade fel. En central `errorHandler` formar svaret.
- Express 5 fångar avvisade promises i handlers. Skriv `async`-handlers utan try/catch-boilerplate.
- I produktion läcker felhanteraren aldrig stacktrace eller interna meddelanden för 500-fel.

## Säkerhet (krav i varje app)

- `helmet()` för säkerhetsheaders.
- `cors()` med explicit allowlist från config (`CORS_ORIGINS`). Aldrig `*` tillsammans med credentials.
- `express.json({ limit: "100kb" })`. Höj bara medvetet per route.
- `express-rate-limit`: generell gräns på `/api` plus strängare gräns på auth och känsliga mutationer.
- `app.set("trust proxy", …)` sätts medvetet efter hostingmiljö, annars blir rate limiting fel.
- NoSQL-injektion: `mongoose.set("sanitizeFilter", true)` globalt, zod-validering av alla filter, och bygg aldrig queries direkt från `req.query`/`req.body`. Plocka ut tillåtna fält explicit. Aldrig `$where`.
- Behörighet kontrolleras i service-lagret för varje resurs ("äger användaren det här?"). Det räcker inte att vara inloggad.
- Lösenord: `@node-rs/argon2` (färdigbyggd, inga installationsskript, till skillnad från `argon2` och `bcrypt`). Tokens och sessioner: httpOnly + Secure + SameSite-cookies, inte localStorage. Byt sessions-id vid inloggning.
- **CSRF:** cookies skickas med automatiskt, så varje muterande anrop (`POST`, `PUT`, `PATCH`, `DELETE`) skyddas i två lager:
  1. Sessionscookien har `SameSite=Lax` (eller `Strict`).
  2. En middleware före routes avvisar muterande anrop med 403 om `Sec-Fetch-Site` är `cross-site`, eller om `Origin` finns och inte står i `CORS_ORIGINS`. Saknas båda headers (äldre klienter, verktyg) släpps anropet igenom bara om det inte bär sessionscookien.

  Tar API:t emot formulär från andra origins, eller delar appen domän med subdomäner du inte kontrollerar, används dessutom `csrf-csrf` (double submit). `GET` ändrar aldrig något.
- Webhooks (t.ex. betalning): verifiera signaturen mot rå body innan något annat görs, och gör hanteringen idempotent (spara händelsens id).
- Använd inte `express-mongo-sanitize`, eftersom den är byggd för Express 4.

## Config och drift

- `.env` läses med Nodes inbyggda stöd (`node --env-file-if-exists=.env` eller `process.loadEnvFile()`), inte med `dotenv`.
- `config/env.ts` läser `process.env`, validerar med zod och kraschar vid start om något saknas. Resten av koden importerar `config`, aldrig `process.env`.
- `.env.example` innehåller bara platshållare (`STRIPE_SECRET_KEY=sk_test_...`), aldrig riktiga värden, inte ens testnycklar.
- Loggning med `pino` + `pino-http` (request-id per anrop). Inga `console.log` i produktionskod. Logga aldrig lösenord, tokens eller personuppgifter.
- `GET /api/health` returnerar `{ ok: true }` och om databasen svarar.
- Graceful shutdown: vid `SIGTERM`/`SIGINT`, sluta ta emot anrop, vänta in pågående, stäng mongoose och avsluta.
- `unhandledRejection` och `uncaughtException` loggas med `logger.fatal` och avslutar processen (exit 1). Processen startas om av hostingen. Fortsätt aldrig i ett okänt tillstånd.
- Fel i produktion ska synas utan att någon läser loggar: koppla in en felövervakning (t.ex. Sentry) innan första riktiga användaren, och skriv i `docs/drift.md` vilken.

## Personuppgifter (GDPR)

- Lagra bara de personuppgifter som en funktion behöver, och skriv i `docs/drift.md` vilka som lagras, varför och hur länge.
- Varje användare kan få ut sina uppgifter (export som JSON) och radera sitt konto. Radering tar bort eller anonymiserar personuppgifterna i alla samlingar, inte bara användardokumentet.
- Data som inte längre behövs rensas enligt lagringstiden, gärna med TTL-index.
- Analys- och spårningsverktyg som sätter cookies kräver samtycke innan de laddas.

## Databas (Mongoose)

- Schema med `timestamps: true`, `strict: true` (standard) och explicita `required`, `enum`, `min`, `max`.
- Index för varje fält som används i filter eller sortering, och unika index där affärsregler kräver det. Index definieras i schemat.
- Uppdateringar med `runValidators: true`.
- Använd `.lean()` för läsning som bara ska returneras.
- Transaktioner (sessions) när flera dokument måste ändras atomärt.
- Ingen relation via inbäddning om datamängden kan växa obegränsat. Referera då med `ObjectId`.
- Produktionsdata säkerhetskopieras automatiskt (Atlas backups eller schemalagd `mongodump`), och en återställning har provats innan första riktiga användaren. Hur står i `docs/drift.md`.
