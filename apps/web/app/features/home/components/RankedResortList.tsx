import {
  formatWeekRange,
  type RankedResort,
  type WeekRange,
} from "@pudersakert/core";
import { Link } from "react-router";
import { FavoriteButton } from "../../../components/FavoriteButton";
import { SeasonBar } from "../../../components/SeasonBar";
import { COUNTRY_NAMES } from "../../../lib/countries";
import { formatCm, formatSafety } from "../../../lib/format";
import "./RankedResortList.css";

interface RankedResortListProps {
  ranked: readonly RankedResort[];
  range: WeekRange;
  labelId: string;
  isFavorite: (id: string) => boolean;
  onToggleFavorite: (id: string) => void;
}

export function RankedResortList({
  ranked,
  range,
  labelId,
  isFavorite,
  onToggleFavorite,
}: RankedResortListProps) {
  const weeks = formatWeekRange(range);
  return (
    <ol className="ranked-list" aria-labelledby={labelId}>
      {ranked.map(({ resort, safety, medianCm }, index) => (
        <li key={resort.id} className="ranked-row">
          <span className="ranked-row__rank">{index + 1}</span>
          <div className="ranked-row__name">
            <Link
              to={`/skidort/${resort.id}?v=${weeks}`}
              className="ranked-row__link"
            >
              {resort.name}
            </Link>
            <span className="ranked-row__place">
              {COUNTRY_NAMES[resort.country]} · {resort.region}
            </span>
          </div>
          <div className="ranked-row__bar">
            <SeasonBar safety={safety} />
          </div>
          <span className="ranked-row__safety">{formatSafety(safety)}</span>
          <span className="ranked-row__median">
            <span className="ranked-row__median-label">median </span>
            {formatCm(medianCm)}
          </span>
          <span className="ranked-row__star">
            <FavoriteButton
              resort={resort}
              active={isFavorite(resort.id)}
              onToggle={() => onToggleFavorite(resort.id)}
            />
          </span>
        </li>
      ))}
    </ol>
  );
}
