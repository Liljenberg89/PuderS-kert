---
name: check-ui
description: Se hur en vy faktiskt ser ut. Tar skärmdumpar i 360, 768 och 1280 px i ljust och mörkt läge, letar efter horisontell scroll, fel i konsolen och misslyckade anrop, och kör en axe-kontroll av tillgängligheten. Används efter att ett gränssnitt byggts eller ändrats, innan det granskas.
argument-hint: "[sökväg eller sökvägar, t.ex. / /recept]"
---

# Kontrollera en vy i webbläsaren

Sidor: $ARGUMENTS (om tomt: de routes som ändrats på branchen, annars `/`).

Utan det här ser du bara koden. Med det ser du vyn som en användare gör, och kan rätta det som syns innan någon annan behöver göra det.

## 1. Förbered

- Kräver dev-beroendena `@playwright/test` och `@axe-core/playwright` i roten. Saknas de, installera dem via npm-vakten som vanligt.
- Webbläsare: skriptet använder Playwrights Chromium, och annars Chrome om den finns på datorn. Finns ingen av dem, kör `npx --no playwright install chromium` en gång (laddar ner en webbläsare, så det kräver godkännande).
- Appen måste köra. Kör den redan (fråga om du är osäker)? Annars starta `npm run dev` i bakgrunden och vänta tills webbadressen svarar. Stoppa den när du är klar, om du startade den.
- Sidor bakom inloggning: skapa en testanvändare i utvecklingsdatabasen och spara en Playwright storageState till `test-results/check-ui/auth.json` med ett litet inloggningsskript. Använd aldrig riktiga konton eller lösenord.

## 2. Kör

```bash
node .claude/skills/check-ui/check-ui.mjs --url http://localhost:5173 --path / --path /recept
```

Flaggor: `--widths 360,768,1280`, `--schemes light,dark`, `--storage test-results/check-ui/auth.json`, `--no-axe`. Skriptet vägrar andra adresser än lokala.

Avslutningskod 0 betyder inga fynd, 2 betyder fynd (se rapporten) och 1 att verktyget inte kunde köra.

## 3. Titta på bilderna

Läs **varje** skärmdump med Read. Rapporten räcker inte, eftersom det mesta som är fel bara syns i bilden. Gå igenom:

- **Layout:** något som krockar, klipps, flödar över eller hamnar fel vid 360 px. Text som bryts illa. Tomrum som inte är avsiktligt.
- **Hierarki:** syns vyns syfte och primära handling direkt?
- **Mörkt läge:** text eller ikoner som försvinner, kvarglömda ljusa ytor, bilder som inte passar.
- **Tillstånd:** visar vyn tom, laddar och fel rimligt? Kontrollera dem i komponenttester om de inte går att framkalla här.
- **Mot Designriktningen** i `CLAUDE.md`, och mot "Alltid" och "Standardval" i `frontend.md`.

## 4. Rätta och kör igen

- axe `critical` och `serious`, horisontell scroll, fel i konsolen och misslyckade anrop rättas alltid.
- Rätta i koden enligt `frontend.md` (nya värden blir tokens), och kör skriptet igen tills fynden är borta eller förklarade.

## 5. Rapportera

- Vilka sidor, bredder och scheman som kontrollerades, och sökvägen till bilderna (`test-results/check-ui/`, ignoreras av git).
- Fynd som rättades, och fynd som finns kvar med skäl.
- Det som fortfarande kräver en människa: tangentbordsnavigering genom hela flödet, skärmläsare, och verkliga enheter.

Skärmdumparna committas inte.
