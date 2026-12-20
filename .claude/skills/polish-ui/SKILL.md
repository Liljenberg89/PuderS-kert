---
name: polish-ui
description: Putsa en vy som ser generisk eller AI-genererad ut. Granskar mot en checklista, föreslår en riktning och åtgärdar efter godkännande i fasta pass (spacing, färg, ikoner, text, typografi, layout, detaljer, bilder och rörelse). Används när ett gränssnitt fungerar men saknar egen karaktär.
argument-hint: "[vy, komponent eller sökväg, t.ex. apps/web/src/features/dashboard]"
disable-model-invocation: true
---

# Putsa en vy

Omfång: $ARGUMENTS
Om inget angavs, fråga vilken vy som ska putsas.

Behåll produkten och laga hantverket. Funktioner, innehåll och sektionernas ordning består. Det som ändras är att varje mått, färg, ord och bild blir ett avsiktligt val, och att vyn till slut bara kan höra till just den här produkten. En vy som är ren men skulle passa vilken produkt som helst är bara nästa mall.

Skillnaden mellan slop och hantverk är var rikedomen hamnar. Slop sprider färg och effekter över ramverket: bakgrunder, knappar, ramar och etiketter. Hantverk håller ramverket lugnt och lägger rikedomen i en eller två delar av innehållet, till exempel ett välritat diagram, ett verkligt objekt eller riktigt innehåll från produktens värld.

## 1. Läs in

- `.claude/rules/standard/frontend.md`, särskilt "Undvik generisk AI-design", och `CLAUDE.md` (varumärke och avvikelser från standarden). `CLAUDE.md` har företräde.
- `apps/web/src/styles/tokens.css` och komponenterna i `components/ui/`.
- Filerna som renderar vyn, och `plan/prd.md` om den finns, för att förstå vad produkten gör och för vem.

Kan du inte se vyn i en webbläsare, bedöm den utifrån koden och säg det. Be gärna om en skärmdump när layouten är svår att avgöra.

## 2. Granska

Gå igenom [signs.md](signs.md) och lista varje fynd på en rad, med `fil:rad`.

## 3. Bestäm hur mycket som ska ändras

- **Mycket slop** (många fynd i färg, typografi, ikoner och text): kör hela processen.
- **Lite slop** (vyn är i stort sett designad): åtgärda bara fynden. Ta riktningen från det befintliga varumärket och behåll palett, typsnitt och layout. Större idéer blir förslag i rapporten, inte ändringar.
- **Ingen slop:** säg det rakt ut och föreslå högst tre små förbättringar med exakta värden. Gör dem bara om användaren vill, och sluta sedan. Ändra aldrig en bra vy bara för att göra den annorlunda.

## 4. Sätt riktningen och vänta

Har `CLAUDE.md` ett avsnitt "Designriktning", utgå från det: skriv Produkt-raden, ta de övriga från avsnittet och fråga bara om vyn behöver något som avsnittet inte täcker. Annars skriver du fem korta rader. Härled dem från vad produkten gör och för vem, aldrig från vad som är trendigt.

- **Produkt:** vad den gör och för vem, i en mening.
- **Karaktär:** två eller tre konkreta ord, som `lugn, exakt, lite varm` eller `snabb, teknisk, lekfull`. Ren, modern, stilren, minimal och premium är inte tillåtna, eftersom de beskriver varje mall.
- **Värld:** platsen eller materialet produkten hör hemma i. En anteckningsapp hör till papper och bläck, ett övervakningsverktyg till instrument och nattskift. Världen styr neutralernas ton och accentfärgen.
- **Höjdpunkter:** en eller två platser där vyn får rik färg och detalj, valda ur det produkten visar. Allt annat är lugnt.
- **Signatur:** en liten detalj som bara den här produkten har och som används konsekvent. Bara en, inte fem.

Har projektet ett riktigt varumärke (logga, färg eller typsnitt som inte är slop), bygg riktningen kring det. En lila-till-blå gradient, gnistor och glöd räknas inte som varumärke, även om de sitter i loggan, om inte användaren säger det.

Visa granskningen och riktningen för användaren och **vänta på svar innan du ändrar något**, eftersom en ändrad riktning senare betyder att allt görs om. Hoppa bara över väntan om användaren redan sagt att du ska köra direkt.

## 5. Åtgärda i pass

Delegera arbetet till `ui-designer`, och skriv uttryckligen att den ska **bygga, inte granska**. Skicka med omfånget, granskningen och den godkända riktningen. Passen görs i den här ordningen, och varje pass görs över hela vyn innan nästa börjar:

1. **Spacing.** 4 px-rutnät via tokens. Lika saker har lika mått. Mindre avstånd inom grupper än mellan dem. Ikoner, etiketter och siffror ligger i var sin linjerade kolumn. Ta bort engångsvärden.
2. **Färg.** I `tokens.css` finns en neutral skala som är tonad mot världen. I appar och dashboards förblir ytorna neutrala, och färgen bärs av innehållet. Tre textroller (primär, sekundär, dämpad). En accentfärg som används sällan. Semantiska färger (grön, röd) är dämpade och betyder alltid något. Kontrasten räknas ut från tokens.
3. **Ikoner.** En uppsättning, en storlek (16 eller 18 px) och en linjebredd. Textens färg. Lika bred ikonruta och lika stort avstånd till etiketten på varje rad. Ta bort ikoner som inte tillför något.
4. **Text.** Görs före typografi och layout, eftersom rubrikens längd avgör dess storlek och placering. Använd fakta som redan står i vyn. Påståenden som inte går att belägga ("Älskas av 10 000+ team") tas bort, eller görs diskreta och specifika om användaren bekräftar att de stämmer. Lista dem i rapporten.
5. **Typografi.** Ett typsnitt för gränssnittet som passar karaktären, plus högst ett till (mono för siffror eller ett rubriktypsnitt). Behåll projektets typsnitt om det är en del av varumärket.
6. **Layout.** Behåll sektionerna och ordningen. Appar har en sidomeny på 240 till 280 px och flytande innehåll som begränsas runt 1440 till 1600 px. En hero har en primär handling och högst en sekundär. Välj en asymmetrisk delning eller text över en stor produktvy hellre än att allt staplas centrerat.
7. **Detaljer.** Nästlade radier stämmer. Ett huvuddiagram som är tydligt störst, och mindre datablock av annat slag. En accentfärg per diagram. Statistikkort med bara siffror. Aktivt tillstånd är ett litet ytsteg, inte en gradient. Synlig fokusmarkering. Signaturen syns där den hör hemma och ingen annanstans.
8. **Bilder och rörelse.** Ta bort dekorativ fyllnad och rörelse utan syfte. Byt inte ut borttagen dekoration mot ny, och byt inte en trend mot en annan (glas, brus, neon, bento). Behöver en vy en genererad bild, lämna en tom yta i rätt storlek och skriv bildprompten i rapporten. Rörelse: en easingkurva, korta tider, och högst en inträdesanimering vid laddning.

Nya värden läggs in som tokens i `tokens.css` och mappas i `theme.css`, aldrig som godtyckliga Tailwind-värden i komponenterna.

## 6. Kontrollera

- `npm run check` är grönt, inklusive `check:tokens`.
- Gå igenom [signs.md](signs.md) igen. Allt som finns kvar åtgärdas.
- **Malltestet:** byt produktnamnet mot en annan produkts. Passar vyn fortfarande? Skärp i så fall texten, höjdpunkten och signaturen.

## 7. Rapportera

- Riktningen (de fem raderna).
- Några rader per pass om vad som ändrades.
- Kontrast för nya eller ändrade färgpar: färgpar, kvot, AA ja/nej.
- Förslag som inte genomfördes, påståenden som behöver bekräftas och eventuella bildprompter.
- Vad som bör kontrolleras manuellt: 360, 768 och 1280 px, tangentbordsnavigering och fokus.

## Gör inte

- Byt inte namn på produkten och ändra inte vad den gör. Hitta inte på funktioner, påståenden eller data.
- Ge inte varje produkt samma utseende. Riktningen bestämmer ton, typsnitt och höjdpunkter, inte vanan.

---

Bygger på [unslop](https://github.com/heydamir/unslop) av Damir Sokolovsky ([@heydamir](https://x.com/heydamir)), licensierad under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Förkortad, översatt och anpassad till standardens tokens, agenter och arbetsflöde. Behåll den här krediteringen i kopior och bearbetningar.
