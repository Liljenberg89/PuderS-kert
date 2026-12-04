import { COUNTRIES, resorts } from "@pudersakert/core";
import { ArrowLeft } from "lucide-react";
import { Link } from "react-router";
import { COUNTRY_NAMES } from "../lib/countries";
import "./not-found.css";

export function meta() {
  return [{ title: "Sidan finns inte – PuderSäkert" }];
}

export default function NotFound() {
  return (
    <div className="page not-found">
      <p className="not-found__code" aria-hidden="true">
        404
      </p>
      <h1>Sidan finns inte</h1>
      <p>
        Den här sidan står inte i almanackan. Kanske stavades ortnamnet fel?
      </p>
      <p>
        <Link to="/">
          <ArrowLeft
            className="icon icon--inline"
            aria-hidden="true"
            strokeWidth={1.75}
          />{" "}
          Till startsidan
        </Link>
      </p>
      <h2>Alla orter</h2>
      {COUNTRIES.map((country) => (
        <section
          key={country}
          aria-labelledby={`land-${country}`}
          className="not-found__country"
        >
          <h3 id={`land-${country}`}>{COUNTRY_NAMES[country]}</h3>
          <ul>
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
    </div>
  );
}
