import {
  CHANCE_LEVELS,
  DEFAULT_SEASON_COUNT,
  measurementElevation,
  OPEN_METEO_MODEL,
  POWDER_THRESHOLD_CM,
  resorts,
} from "@pudersakert/core";
import { ExternalLink } from "../components/ExternalLink";
import { dataset } from "../lib/dataset";
import { ABOUT_NUMBERS_ID, formatChanceLimits } from "../lib/format";
import { pageMeta } from "../lib/seo";
import "./about.css";

export function meta() {
  return pageMeta({
    title: "Om datan – PuderSäkert",
    description:
      "Hur PuderSäkert räknar puderdagar och pudersäkerhet, var datan kommer ifrån och vad den inte klarar.",
    path: "/om",
  });
}

const example = resorts.find((r) => r.id === "st-anton")!;

export default function About() {
  const seasons = dataset.meta?.seasons;
  return (
    <article className="page about">
      <h1>Om datan</h1>
      <p className="lead">
        PuderSäkert visar vilka veckor som historiskt oftast har gett puder, ort
        för ort. Det är statistik över tidigare vintrar, inte en prognos.
      </p>

      <h2 id={ABOUT_NUMBERS_ID}>Så läser du siffrorna</h2>
      <dl className="about__terms">
        <div>
          <dt>Puder 8 av 20 vintrar</dt>
          <dd>
            Under 8 av de senaste 20 vintrarna kom minst en puderdag den vecka
            (eller de veckor) du valt. Standard är de senaste{" "}
            {DEFAULT_SEASON_COUNT} vintrarna, och du kan också räkna på 5 eller
            10.
          </dd>
        </div>
        <div>
          <dt>Chansnivåerna</dt>
          <dd>
            Andelen vintrar med puder sammanfattas i fyra nivåer. Ju bättre
            nivå, desto mörkare färg (ljusare i mörkt läge), och nivån står
            alltid i ord bredvid.
            <ul className="about__levels">
              {CHANCE_LEVELS.map((level) => (
                <li key={level.id} data-chance={level.id}>
                  <span className="chance-swatch" aria-hidden="true" />
                  <span>
                    <strong>{level.label}</strong>: puder{" "}
                    {formatChanceLimits(level)} av vintrarna
                  </span>
                </li>
              ))}
            </ul>
          </dd>
        </div>
        <div>
          <dt>Rutorna</dt>
          <dd>
            En ruta per vinter. Fylld ruta betyder minst en puderdag den veckan,
            tom ruta att det inte kom någon. I listan på startsidan står de
            fyllda rutorna först, så att antalet syns direkt. På ortsidan står
            de i tidsordning, den äldsta vintern till vänster: håll muspekaren
            över en ruta för att se vilken vinter det är.
          </dd>
        </div>
        <div>
          <dt>Kalenderremsan</dt>
          <dd>
            På ortsidan visar en remsa hela säsongen, från vecka 40 till vecka
            17, med en ruta per vecka i nivåns färg. Under den står vilka veckor
            som hör till varje nivå.
          </dd>
        </div>
        <div>
          <dt>Nysnö ett normalt år</dt>
          <dd>
            Hur många cm snö som brukar falla under hela veckan, räknat som
            medianen: hälften av vintrarna fick mer, hälften mindre. En enstaka
            rekordvinter drar därför inte upp siffran. Har du valt flera veckor
            är det summan för alla veckorna.
          </dd>
        </div>
        <div>
          <dt>Ordningen</dt>
          <dd>
            Orterna och veckorna sorteras först på hur många vintrar som gav
            puder och sedan på nysnö ett normalt år.
          </dd>
        </div>
      </dl>

      <h2>Puderdag</h2>
      <p>
        Ett dygn räknas som puderdag när det har fallit minst{" "}
        {POWDER_THRESHOLD_CM} cm snö under 24 timmar i följd, och minst hälften
        av den snön föll just det dygnet. Fönstret får gå över midnatt, så 8 cm
        sent på kvällen och 8 cm på natten räknas. Jämnt små snöfall, till
        exempel 3 cm om dagen i en vecka, räknas inte. En lång dump kan ge
        puderdag flera dygn i rad. Dygnen räknas i ortens lokala tid.
      </p>

      <h2>Vintrarna</h2>
      <p>
        En vinter räknas från vecka 40 till vecka 17, och bara avslutade vintrar
        räknas med.
        {seasons && seasons.length > 0
          ? ` Datan omfattar vintrarna ${seasons[0]}–${seasons.at(-1)}.`
          : ""}{" "}
        Vecka 53, som finns vissa år, räknas in i vecka 52. Saknas data för en
        vecka räknas den vintern inte med för den veckan, och inget fylls i.
      </p>

      <h2>Mäthöjd</h2>
      <p>
        Snöfallet hämtas för en mäthöjd mitt emellan ortens dalstation och
        högsta lift. För {example.name} är det {measurementElevation(example)}{" "}
        m. Lägre ner faller en del av nederbörden som regn, så dalen får ofta
        mindre snö än vad som visas här.
      </p>

      <h2>Modellens begränsningar</h2>
      <p>
        Datan är modellerad, inte uppmätt på plats. Den kommer från återanalysen
        ERA5 (modellen {OPEN_METEO_MODEL} hos Open-Meteo), där snöfallet räknas
        i ett rutnät på cirka 25–30 km och skalas ner till mäthöjden med en
        finare modell på cirka 9 km. Ett så grovt rutnät jämnar ut lokala dumpar
        och underskattar ofta de största snöfallen, särskilt i branta berg och i
        fjällen. Siffrorna fungerar därför bra för att jämföra veckor och orter
        med varandra, men inte som exakta centimeter.
      </p>

      <h2>Källa och licens</h2>
      <p>
        Väderdata:{" "}
        <ExternalLink href="https://open-meteo.com/">Open-Meteo</ExternalLink>,
        licens{" "}
        <ExternalLink href="https://creativecommons.org/licenses/by/4.0/">
          CC BY 4.0
        </ExternalLink>
        . Datan är bearbetad: timvärden har sammanställts till puderdagar,
        största snöfall på 24 timmar och total nysnö per vecka och vinter.
      </p>
      <p>
        Innehåller modifierad Copernicus Climate Change Service-information.
      </p>
      <p className="about__credit">
        Fotot på startsidan är taget av Hendrik Morkel i Tokachi på Hokkaido och
        publicerat på{" "}
        <ExternalLink href="https://unsplash.com/photos/tOfSrHC6n8A">
          Unsplash
        </ExternalLink>{" "}
        under Unsplash-licensen.
      </p>
    </article>
  );
}
