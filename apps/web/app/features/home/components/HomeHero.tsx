import type { MouseEvent } from "react";
import { HERO_IMAGE } from "../heroImage";
import "./HomeHero.css";

/** id på sektionen med rankingen. Finns även innan sidan är hydrerad, så länken fungerar utan JS. */
export const RANKING_SECTION_ID = "rankingen";
/** id på rankingens rubrik. Den får fokus när man följer länken. */
export const RANKING_HEADING_ID = "ranking-rubrik";

/**
 * Följer länken till rankingen: scrollar mjukt (eller direkt vid minskad rörelse) och lägger
 * fokus på rubriken, så att nästa Tab går vidare in i filtren och listan. Utan JS hoppar
 * webbläsaren till sektionen med vanlig ankarlänk.
 */
function goToRanking(event: MouseEvent<HTMLAnchorElement>) {
  const target =
    document.getElementById(RANKING_HEADING_ID) ??
    document.getElementById(RANKING_SECTION_ID);
  if (!target) return;
  event.preventDefault();
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  target.scrollIntoView({
    behavior: reduce ? "auto" : "smooth",
    block: "start",
  });
  target.focus({ preventScroll: true });
}

/**
 * Startsidans ingress: helbredd foto i full färg med frågan, en mening om underlaget och en
 * länk ner till rankingen. Texten står mörk direkt på snön, uppe till vänster.
 */
export function HomeHero() {
  return (
    <header className="home-hero">
      {/* Ren stämning, därför alt="". H1:an bär budskapet. Fotograf och källa står på om-sidan och i IMAGE-CREDITS.md. */}
      <picture className="home-hero__photo">
        <source
          type="image/avif"
          srcSet={HERO_IMAGE.avif}
          sizes={HERO_IMAGE.sizes}
        />
        <source
          type="image/webp"
          srcSet={HERO_IMAGE.webp}
          sizes={HERO_IMAGE.sizes}
        />
        <img
          src={HERO_IMAGE.fallback}
          srcSet={HERO_IMAGE.jpeg}
          sizes={HERO_IMAGE.sizes}
          width={HERO_IMAGE.width}
          height={HERO_IMAGE.height}
          alt=""
          loading="eager"
          decoding="async"
          fetchPriority="high"
        />
      </picture>
      <div className="home-hero__inner">
        <div className="home-hero__text">
          <h1>Vilken vecka ger oftast puder?</h1>
          <p className="home-hero__lead">
            Statistik från 20 vintrar för 40 orter i Norden och Alperna.
          </p>
          <a
            className="home-hero__cta"
            href={`#${RANKING_SECTION_ID}`}
            onClick={goToRanking}
          >
            Se säkraste orterna <span aria-hidden="true">↓</span>
          </a>
        </div>
      </div>
    </header>
  );
}
