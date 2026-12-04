import { Link, NavLink, useLocation } from "react-router";
import "./SiteHeader.css";

export function SiteHeader() {
  // Startsidan har frågan som synlig H1 i ingressen, så den upprepas inte här, och sidhuvudet
  // ligger genomskinligt ovanpå ingressens foto.
  const isHome = useLocation().pathname === "/";
  return (
    <header
      className={isHome ? "site-header site-header--over-photo" : "site-header"}
    >
      <div className="site-header__inner">
        <div className="site-header__brand">
          <Link to="/" className="site-header__wordmark">
            PuderSäkert
          </Link>
          {isHome ? null : (
            <p className="site-header__tagline">
              Vilken vecka ger oftast puder?
            </p>
          )}
        </div>
        <nav aria-label="Huvudmeny" className="site-header__nav">
          <NavLink to="/" end>
            Orter
          </NavLink>
          <NavLink to="/om">Om datan</NavLink>
        </nav>
      </div>
    </header>
  );
}
