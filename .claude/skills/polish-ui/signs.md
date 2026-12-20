# Tecken på generisk AI-design

Gå igenom varje grupp och notera varje fynd med `fil:rad`. Varje rad visar tecknet och åtgärden. Åtgärderna utgår från standardvalen i `frontend.md`. Har Designriktningen i `CLAUDE.md` medvetet valt något annat, till exempel tunga rubriker, är det inget fynd.

## Ytor och färg

- Lila-till-blå eller violett-till-rosa gradienter på bakgrunder, kort, knappar eller aktivt menyval → en neutral yta, accent bara där den betyder något
- Gradienttext i rubriker, siffror eller logga → enfärgad primär textfärg
- Färgad glöd, som `shadow-[0_0_20px_rgba(139,92,246,0.5)]`, eller `drop-shadow` på emoji → ta bort, djup skapas med ytsteg och hårlinjer
- Färgfläckar eller suddiga blobbar bakom innehållet → ta bort
- Neonramar eller ramar i stark färg → hårlinje med 6–10 % opacitet
- Många nästan likadana nyanser för text, som fem olika lavendel → tre textroller ur en neutral skala
- Allt är framhävt, så inget sticker ut → en accent, använd en eller två gånger per vy
- Glaskort med vit inre highlight och färgad skugga → en enkel upphöjd yta med hårlinje

## Typografi

- Rubriker med vikt 800 eller 900 utan att riktningen valt det → 400–500, med hierarki genom storlek
- VERSALA etiketter med bred spärrning, som `NAVIGATION` → meningsversal
- För många storlekar och vikter i samma vy → några steg ur skalan, vikterna 400 och 500
- Siffror i blandade format, som `48 210 kr` bredvid `124 860,40 kr` → ett format, `tabular-nums`
- Negativ spärrning på liten text → noll eller något positiv
- Ett enstaka ord i rubriken framhävt med kursiv, fetstil eller annan färg → ta bort betoningen och låt rubriken säga det själv

## Ikoner

- Emoji som menyikoner, etikettdekoration eller status, som 🏠 🚀 💰 ⚠️ 🔥 → en uppsättning linjeikoner, eller ingenting
- Emoji i pills och räknare, som `18 👤` → bara siffran
- Ikoner i många storlekar och färger → en storlek, en linjebredd, textens färg
- Ikoner som hamnar utanför kolumnen → lika bred ikonruta på varje rad
- ✨ på allt som har med AI att göra → ta bort

## Spacing

- Godtyckliga värden, som `mt-[13px]` eller `h-[31px]` → steg på 4 px-skalan via tokens
- Rader i samma lista med olika höjd eller avstånd → en höjd, ett avstånd
- Grupper som ligger närmare grannarna än sina egna delar → mindre avstånd inom grupper, större mellan
- Olika utfyllnad i kort som står bredvid varandra → samma utfyllnad
- Stort tomrum ovanför en sektion och trångt under → jämn rytm

## Text

- Hälsningsrubriker, som `Välkommen tillbaka, Anna! 👋` → sidans namn eller perioden som rubrik
- Utropstecken och `!!` → ett vanligt påstående
- Förändringar utan referens, som `+12%!!` → `+12 % mot förra månaden`
- Pratiga platshållare, som `Sök efter vad som helst...` → `Sök`
- Hypeord, som superladda, sömlös, lås upp, magisk, revolutionera → vad saken faktiskt gör
- Punkt efter etiketter och knappar → ingen punkt
- Exempeldata som ser falsk ut, som `123 456 kr` eller `[X]` → rimliga siffror och namn

## Komponenter

- Glödande pills för räknare, planer, kortkommandon eller status → diskret text (gärna mono) eller en tangentsymbol
- `PRO`-, `Nytt ✨`- och `Beta 🚀`-märken överallt → ta bort, eller ett diskret textmärke
- Allt är pills, från sökfält till knappar och kort → radie efter storlek, nästlade radier som stämmer
- Diagram med regnbågsstaplar, glödande eller pillformade staplar → en eller två serier, dämpat rutnät, en accent
- Varje diagram i flera nyanser av accenten → neutrala steg, accent bara på det som spelar roll
- Minidiagram eller staplar tillagda i varje statistikkort → siffran, etiketten och förändringen
- Lika breda kort bredvid varandra med samma innehåll → ett huvuddiagram, kompakta siffror, varierade bredder
- Logga som gradientruta med gnista eller blank kula → produktnamnet som text plus ett enkelt, enfärgat märke

## Landningssidor och hero

- Ett pill-märke ovanför rubriken, som `✨ Nu lanserar vi X 2.0` → ta bort, eller en diskret textlänk om det är en riktig nyhet
- En rubrik som passar vilken produkt som helst, som `Superladda ditt arbetsflöde med AI` → vad produkten gör och för vem
- Gradient eller skimmer på rubriken → enfärgad text
- Svävande blobbar, klot, rutnät och glödande linjer bakom heron → lugn bakgrund eller en riktig produktvy
- Allt staplat och centrerat → asymmetrisk delning, eller text över en stor produktvy
- Tre eller fler knappar, eller chips och avatarer under knapparna → en primär och högst en sekundär handling
- `Över 10 000 nöjda team`, rader med avatarer eller fem stjärnor utan källa → fråga om det stämmer, gör det sedan diskret och specifikt eller ta bort det
- Funktionskort med emoji, fet rubrik och en vag rad var → färre funktioner, konkret text, linjeikoner eller inga ikoner

## Bilder

- Blanka 3D-blobbar, klot, flytande krom eller lila nebulosor som herobild → produkten själv eller en konkret metafor för vad den gör
- Robotar, glödande hjärnor, kretsmönster eller hologram för AI → ta bort, eller visa vad AI:n faktiskt producerar
- Text, falska knappar eller falsk logga inbakade i en bild → riktig text på sidan och en bild utan text
- En bild i varje sektion → en bild där den hjälper, oftast bara i heron

## Rörelse

- `animate-pulse`, `animate-ping` eller pulserande glöd på sådant som inte är live → statiskt
- `transition-all` och `hover:scale` på kort och knappar → färg- eller ytsteg vid hover, en liten nedskalning vid tryck
- Studsande fjädrar och överskjut i enkla gränssnitt → en ease-out-kurva
- Allt flyger in från olika håll vid laddning, eller varje sektion tonar in för sig → ingen inträdesrörelse, eller en enda orkestrerad för hela vyn
- Parallax och element som svävar vid scroll → statisk layout
- Animerad `width`, `height`, `top` eller `left` → `transform` och `opacity`

## Mallutseende

Det här är inte slop, men det är vad en uppstädad vy faller tillbaka till när ingen fattat ett beslut. Håll utkik efter det efter passen.

- Helt grå sida, Inter, vit text och den gamla varumärkesfärgen på en enda knapp, för en produkt vars värld är varm eller ljus → en skala tonad mot världen och en accent därifrån
- En rubrik som skulle passa en annan produkt om man bytte namnet → säg vad den här produkten gör, med dess egna substantiv
- En hero-yta som är en tom ruta eller en generisk bild → en produktförhandsvisning i kod
- Varje produkt får samma layout, typsnitt och palett → låt riktningen bestämma

---

Bygger på `references/signs.md` i [unslop](https://github.com/heydamir/unslop) av Damir Sokolovsky ([@heydamir](https://x.com/heydamir)), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Översatt, förkortad och anpassad. Behåll den här krediteringen i kopior och bearbetningar.
