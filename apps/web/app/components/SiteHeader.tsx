import { Link, NavLink } from "react-router";
import "./SiteHeader.css";

export function SiteHeader() {
  return (
    <header className="site-header">
      <div className="site-header__inner">
        <div className="site-header__brand">
          <Link to="/" className="site-header__wordmark">
            PuderSäkert
          </Link>
          <p className="site-header__tagline">Vilken vecka ger oftast puder?</p>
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
