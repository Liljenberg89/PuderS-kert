import { CHANCE_LEVELS } from "@pudersakert/core";
import { formatChanceLimits } from "../lib/format";
import "./ChanceKey.css";

/** Chansnivåerna med färg, namn och gränser i procent, hämtade från CHANCE_LEVELS. */
export function ChanceKey() {
  return (
    <ul className="chance-key" aria-label="Chansnivåer">
      {CHANCE_LEVELS.map((level) => (
        <li key={level.id} data-chance={level.id}>
          <span className="chance-swatch" aria-hidden="true" />
          <span>
            {level.label}{" "}
            <span className="chance-key__limits">
              {formatChanceLimits(level)}
            </span>
          </span>
        </li>
      ))}
    </ul>
  );
}
