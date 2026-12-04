import { SeasonBar } from "../../../components/SeasonBar";
import "./HomeHero.css";

const EXAMPLE = { hits: 8, seasons: 10, ratio: 0.8 } as const;

/** Startsidans ingress: rubrik, vad sajten svarar på, hur årsstapeln läses och en plansch. */
export function HomeHero() {
  return (
    <header className="home-hero">
      <div className="home-hero__text">
        <p className="home-hero__eyebrow">
          Snöalmanacka för Norden och Alperna
        </p>
        <h1>Vilken vecka ger oftast puder?</h1>
        <p className="home-hero__lead">
          Välj en vecka och se hur ofta den har gett nysnö på varje ort under de
          senaste vintrarna. Det är statistik över tidigare säsonger, inte en
          prognos.
        </p>
        <p className="home-hero__key">
          <span className="home-hero__key-bar">
            <SeasonBar safety={EXAMPLE} />
          </span>
          <span>
            <strong>8 av 10 år</strong> betyder minst en puderdag den veckan i 8
            av de 10 senaste vintrarna.
          </span>
        </p>
      </div>
      <figure className="home-hero__plate">
        <span className="home-hero__tint">
          <img
            src="/images/nysno-la-clusaz.webp"
            width={960}
            height={597}
            alt="Två skidåkare går uppför ett spår i djup nysnö mellan granar tyngda av snö."
            decoding="async"
            fetchPriority="high"
          />
        </span>
        <figcaption>
          La Clusaz, Franska Alperna. Foto: Victoire Joncheray
        </figcaption>
      </figure>
    </header>
  );
}
