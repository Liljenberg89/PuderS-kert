---
paths:
  - "apps/site/**"
  - "site/**"
---

# Hemsidor (publika sidor som ska hittas)

> Gäller sidor som ska synas på Google och delas: startsida, produktsidor, priser, blogg, hjälp. Appen bakom inloggning följer `frontend.md`.

## Stack

- Publika sidor byggs i `apps/site` med **Astro**, som genererar färdig HTML vid bygget. En React-SPA visar en tom sida tills JavaScript körts, vilket sökmotorer och länkförhandsvisningar hanterar dåligt.
- Interaktiva delar (ett formulär, en kalkylator) blir React-komponenter med `@astrojs/react` och `client:visible` eller `client:idle`. Resten av sidan skickar inget JavaScript.
- Har projektet både hemsida och app delar de tokens: flytta `tokens.css` och `theme.css` till `packages/ui/styles/` och importera dem från båda. "Styling", "Designriktning", "Alltid" och "Standardval" i `frontend.md` gäller också här. Läs dem.
- Är hemsidan bara en eller två sidor i en app som redan finns, kan den ligga i `apps/web` om den förrenderas. Skriv valet i `CLAUDE.md` under "Avvikelser från standarden".

## Varje sida

- `<html lang>` satt. En unik `<title>` (högst ca 60 tecken) och `<meta name="description">` (ca 150 tecken) som säger vad sidan erbjuder.
- Kanonisk URL (`<link rel="canonical">`), och en adress per innehåll (inga dubbletter med och utan snedstreck).
- Open Graph och Twitter: `og:title`, `og:description`, `og:image` (1200×630, med text som går att läsa i liten storlek), `og:url`.
- En `h1` per sida, rubriker i ordning, och länktexter som säger vart de leder.
- Strukturerad data (JSON-LD) där den passar: `Organization`, `Product`, `Article`, `FAQPage`, `BreadcrumbList`.
- Bilder: Astros `<Image>`, med `width`/`height`, moderna format och `alt`. Bara bilden i första vyn får `loading="eager"` och `fetchpriority="high"`.

## Webbplatsen

- `@astrojs/sitemap` genererar `sitemap.xml`, och `robots.txt` pekar på den. Sidor som inte ska indexeras (tack-sidor, interna) har `noindex` och ligger inte i sitemappen.
- En egen 404-sida med länk tillbaka.
- Flyttade sidor får en permanent omdirigering (301), inte en ny tom sida.
- Typsnitt: självhostade, `font-display: swap`, och bara de vikter som används.

## Prestanda

Mål (mobil, uppmätt med Lighthouse eller `/check-ui` mot `astro preview`): LCP under 2,5 s, CLS under 0,1, INP under 200 ms, och under 100 kB JavaScript på en vanlig sida. Ett bygge som missar målen rättas innan det publiceras.

## Juridik

- Analysverktyg som sätter cookies eller spårar mellan sajter kräver samtycke innan de laddas. Välj hellre ett cookiefritt alternativ.
- En sida om integritet (personuppgiftspolicy) som stämmer med `docs/drift.md`.

## Kontroll innan du är klar

- `npm run check` och `npm run build -w apps/site` är gröna.
- `/check-ui` mot `astro preview` på de ändrade sidorna.
- Varje ny sida har title, description, kanonisk URL och Open Graph, och finns i sitemappen.
