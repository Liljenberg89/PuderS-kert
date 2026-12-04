import {
  measurementElevation,
  OPEN_METEO_MODEL,
  POWDER_THRESHOLD_CM,
  resorts,
} from "@pudersakert/core";
import { ExternalLink } from "../components/ExternalLink";
import { dataset } from "../lib/dataset";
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

      <h2>Puderdag</h2>
      <p>
        Ett dygn räknas som puderdag när det har fallit minst{" "}
        {POWDER_THRESHOLD_CM} cm snö under 24 timmar i följd, och minst hälften
        av den snön föll just det dygnet. Fönstret får gå över midnatt, så 8 cm
        sent på kvällen och 8 cm på natten räknas. Jämnt små snöfall, till
        exempel 3 cm om dagen i en vecka, räknas inte. En lång dump kan ge
        puderdag flera dygn i rad. Dygnen räknas i ortens lokala tid.
      </p>

      <h2>Pudersäkerhet</h2>
      <p>
        Pudersäkerheten är hur många av de senaste säsongerna som hade minst en
        puderdag under den vecka (eller de veckor) du valt, till exempel ”8 av
        10 år”. Orter med samma värde sorteras på mediansnöfallet under
        veckorna. Du kan välja att räkna på de senaste 5, 10 eller 20
        säsongerna.
        {seasons && seasons.length > 0
          ? ` Datan omfattar säsongerna ${seasons[0]}–${seasons.at(-1)}.`
          : ""}
      </p>
      <p>
        En säsong räknas från vecka 40 till vecka 17. Vecka 53, som finns vissa
        år, räknas in i vecka 52. Saknas data för en vecka räknas den säsongen
        inte med för den veckan, och inget fylls i.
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
        största snöfall på 24 timmar och total nysnö per vecka och säsong.
      </p>
      <p>
        Innehåller modifierad Copernicus Climate Change Service-information.
      </p>
      <p className="about__credit">
        Fotot på startsidan är taget av Victoire Joncheray i La Clusaz och
        publicerat på{" "}
        <ExternalLink href="https://unsplash.com/photos/two-people-skiing-on-snow-near-pinetrees-WCpo65UqYSM">
          Unsplash
        </ExternalLink>{" "}
        under Unsplash-licensen.
      </p>
    </article>
  );
}
