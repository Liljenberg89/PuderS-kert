import type { RankedResort } from "@pudersakert/core";
import { Link } from "react-router";
import { FavoriteButton } from "../../../components/FavoriteButton";
import { SeasonBar } from "../../../components/SeasonBar";
import { WeatherNote } from "../../../components/WeatherNote";
import { chanceOf } from "../../../lib/chance";
import { COUNTRY_NAMES } from "../../../lib/countries";
import { formatCm, formatSafety } from "../../../lib/format";

interface RankedResortRowProps {
  item: RankedResort;
  rank: number;
  /** Veckorna i URL-form ("8-9") för länken och i text ("v.8–9") för etiketten. */
  weeksParam: string;
  weeksText: string;
  favorite: boolean;
  onToggleFavorite: () => void;
}

/** En ort i rankingen. Kort på mobil, tabellrad från 48rem (se RankedResortList.css). */
export function RankedResortRow({
  item: { resort, safety, medianCm, medianTempC, dryShare },
  rank,
  weeksParam,
  weeksText,
  favorite,
  onToggleFavorite,
}: RankedResortRowProps) {
  const level = chanceOf(safety);
  return (
    <li className="ranked-row">
      <span className="ranked-row__rank">{rank}</span>
      <div className="ranked-row__name">
        <Link
          to={`/skidort/${resort.id}?v=${weeksParam}`}
          className="ranked-row__link"
        >
          {resort.name}
        </Link>
        <span className="ranked-row__place">
          {COUNTRY_NAMES[resort.country]} · {resort.region}
        </span>
      </div>
      <div className="ranked-row__bar">
        {/* Utan vinterhistorik: de fyllda rutorna står först, så att antalet syns direkt. */}
        <SeasonBar safety={safety} />
      </div>
      <div className="ranked-row__stats">
        <span className="ranked-row__safety">
          {level ? (
            <span className="ranked-row__level">{level.label}</span>
          ) : null}{" "}
          <span className="ranked-row__count">
            {level ? <span className="ranked-row__label">Puder </span> : null}
            {formatSafety(safety)}
          </span>
        </span>
        <span className="ranked-row__snow">
          <span className="ranked-row__label">Normalt </span>
          {formatCm(medianCm)}
          <span className="ranked-row__label"> nysnö under {weeksText}</span>
        </span>
      </div>
      <WeatherNote
        className="ranked-row__weather"
        weather={{ medianTempC, dryShare }}
        safety={safety}
      />
      <span className="ranked-row__star">
        <FavoriteButton
          resort={resort}
          active={favorite}
          onToggle={onToggleFavorite}
        />
      </span>
    </li>
  );
}
