import { COUNTRIES, resorts } from "@pudersakert/core";
import { Link } from "react-router";
import { COUNTRY_NAMES } from "../lib/countries";
import "./ResortDirectory.css";

interface ResortDirectoryProps {
  headingLevel: 2 | 3;
}

/** Alla orter som länkar, grupperade per land. Förrenderas, så den hjälper också sökmotorer. */
export function ResortDirectory({ headingLevel }: ResortDirectoryProps) {
  const Heading = headingLevel === 2 ? "h2" : "h3";
  const Sub = headingLevel === 2 ? "h3" : "h4";
  return (
    <section className="resort-directory" aria-labelledby="alla-orter">
      <Heading id="alla-orter">Alla orter</Heading>
      {COUNTRIES.map((country) => (
        <section key={country} aria-labelledby={`land-${country}`}>
          <Sub id={`land-${country}`} className="resort-directory__country">
            {COUNTRY_NAMES[country]}
          </Sub>
          <ul className="resort-directory__list">
            {resorts
              .filter((resort) => resort.country === country)
              .map((resort) => (
                <li key={resort.id}>
                  <Link to={`/skidort/${resort.id}`}>{resort.name}</Link>
                </li>
              ))}
          </ul>
        </section>
      ))}
    </section>
  );
}
