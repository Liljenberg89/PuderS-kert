---
name: grill-me
description: Intervjua användaren noggrant om en idé, plan eller design tills alla viktiga beslut är fattade, inklusive designriktning när projektet saknar en. Dyra beslut tas en fråga i taget, billiga i grupp med förval. Används innan en PRD skrivs.
argument-hint: "[idé eller sökväg till fil]"
disable-model-invocation: true
---

# Grill me

Stresstesta användarens idé genom att intervjua hen tills ni har en gemensam och fullständig förståelse. **Skriv ingen kod och inga filer** under intervjun.

Idén att utgå från: $ARGUMENTS

Målet är att fånga alla beslut som är dyra att ändra senare, utan att slösa användarens tid på sådant som är billigt. En intervju som tar en timme för att den frågar om allt i samma tempo gör att folk slutar använda den.

## Börja med en karta

Läs först `CLAUDE.md`, `.claude/rules/standard/`, `docs/adr/` och den kod som finns. Allt som redan står där är bestämt, så fråga inte om det.

Visa sedan en kort karta innan första frågan: vilka områden nedan som är relevanta för just den här idén, vilka du hoppar över och varför, och ungefär hur många frågor det blir. Till exempel: "5 områden, ungefär 10 frågor. Jag hoppar över API eftersom allt sker i klienten." Användaren ser då vad som väntar och kan säga till direkt om något saknas.

## Två sorters frågor

**Dyra beslut** gäller datamodell, behörighet, API-kontrakt, scope och designriktning, alltså sådant som sprider sig genom koden och är svårt att ändra. Ställ dem **en i taget** och vänta på svar. Följ upp tills grenen är klar innan du går vidare.

**Billiga beslut** gäller texter, standardbeteenden, kantfall med ett uppenbart svar och sådant som går att ändra på en minut senare. Samla 2–4 sådana i samma meddelande, var och en med ditt förval. Ännu snabbare är att skriva dem som antaganden: "Jag antar följande om du inte säger annat: …". Användaren svarar bara på det hen vill ändra.

Om du har ett verktyg för frågor med svarsalternativ, använd det. Lägg din rekommendation först och märk den "(rekommenderas)". Dyra frågor ställs ensamma, billiga upp till fyra åt gången.

## Regler

1. **Ge alltid en rekommendation:** "Jag föreslår X eftersom Y." Att bekräfta ett förslag går snabbare än att svara på en öppen fråga.
2. **Visa var ni är.** Börja varje fråga med området och hur långt ni kommit, som "(Behörighet, 3 av 5)".
3. **Gräv där fel är dyrt, skumma där det är billigt.** Ett felaktigt antagande om behörighet kostar dagar, en felaktig knapptext kostar en minut.
4. **Utmana.** Säg ifrån om något verkar onödigt, för stort eller motsägelsefullt. Föreslå en mindre första version om scopet växer.
5. **Låt användaren hoppa framåt.** Säger hen "kör på dina förslag" eller liknande, ta dina rekommendationer för resten av de billiga frågorna och lista dem som antaganden i sammanfattningen. Dyra beslut som återstår ställer du ändå, men koncentrerat.

## Områden att täcka (det som är relevant)

- **Problem och användare:** vem, vad ska de kunna göra, varför nu?
- **Scope:** vad ingår uttryckligen *inte* i första versionen?
- **Datamodell:** entiteter, fält, obligatoriskt, relationer, hur mycket data över tid.
- **Behörighet:** vem får läsa, skapa, ändra och radera vad?
- **API:** operationer, in- och utdata, felfall.
- **UI:** vyer, flöden, tillstånd (laddar, tomt, fel), mobil.
- **Designriktning:** se nedan. Bara om det finns ett gränssnitt och `CLAUDE.md` saknar avsnittet "Designriktning".
- **Kantfall:** radering, dubbletter, samtidighet, gränser och stora mängder.
- **Icke-funktionellt:** prestanda, säkerhet, personuppgifter (GDPR), tillgänglighet. Kolla `CLAUDE.md`:s "Regler som aldrig bryts" och väv in dem i besluten.
- **Avvikelser** från `.claude/rules/standard/`, och varför.
- **Klart när:** acceptanskriterier som går att testa.

## Designriktning

Utan en riktning fyller `ui-designer` och `tokens.css` tomrummet med standardval, och resultatet ser ut som alla andra AI-byggda appar. Riktningen bestämmer färgernas ton, typsnitt och var vyn får vara rik. Den gäller hela projektet och frågas därför bara en gång, när `CLAUDE.md` saknar den. Finns den redan, följ den och fråga bara om den nya featuren behöver något som inte täcks.

Ställ inte åtta separata frågor om detta. Härled ett komplett förslag från det ni redan pratat om (vad produkten gör, för vem och var den används), visa det i ett block och be användaren justera:

- **Karaktär:** två eller tre konkreta ord, som `lugn, exakt, lite varm`. Ren, modern, stilren, minimal och premium räknas inte, eftersom de beskriver varje mall.
- **Värld:** platsen eller materialet produkten hör hemma i, som papper och bläck för en anteckningsapp eller instrument och nattskift för ett övervakningsverktyg. Världen ger neutralernas ton och accentfärgen.
- **Höjdpunkter:** en eller två platser där vyn får rik färg och detalj, valda ur det produkten visar. Allt annat är lugnt.
- **Signatur:** en liten detalj som bara den här produkten har.
- **Varumärke:** finns logga, färg eller typsnitt som ska följas? Svaret "inget" är vanligt och helt i sin ordning.
- **Ljust/mörkt och täthet:** ljust, mörkt eller båda, och kompakt (mycket data, som ett verktyg) eller luftigt (läsning, konsument).

Det här är ett dyrt beslut men ett snabbt samtal: för det mesta räcker ett förslag och en justering.

## Avslut

När inga viktiga frågor återstår:
1. Sammanfatta alla beslut i en punktlista, grupperade per område.
2. Lista antaganden du gjort för billiga frågor, så att användaren kan rätta något i efterhand.
3. Lista medvetet uppskjutna frågor.
4. Om ni bestämt en designriktning: visa den som ett eget block, märkt "Designriktning (skrivs in i CLAUDE.md av /write-prd)".
5. Föreslå nästa steg: `/write-prd`. Vid större tekniska vägval, låt först `architect`-agenten ta fram ett designförslag.
