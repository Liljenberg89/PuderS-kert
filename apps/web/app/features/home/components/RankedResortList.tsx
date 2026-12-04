import {
  formatWeekRange,
  type RankedResort,
  type ResortWeeklyFile,
  type SeasonCount,
  type WeekRange,
} from "@pudersakert/core";
import { Link } from "react-router";
import { FavoriteButton } from "../../../components/FavoriteButton";
import { SeasonBar } from "../../../components/SeasonBar";
import { COUNTRY_NAMES } from "../../../lib/countries";
import { formatCm, formatSafety, formatWeeks } from "../../../lib/format";
import { winterHistory } from "../../../lib/seasonHistory";
import "./RankedResortList.css";

interface RankedResortListProps {
  ranked: readonly RankedResort[];
  /** Datafilerna, för årsstapelns vinter-för-vinter-ordning. */
  files: ReadonlyMap<string, ResortWeeklyFile>;
  range: WeekRange;
  seasons: SeasonCount;
  labelId: string;
  isFavorite: (id: string) => boolean;
  onToggleFavorite: (id: string) => void;
}

/** Etiketter för siffrorna. Synliga i mobilkortet, kolumnrubriker på desktop. */
const SAFETY_LABEL = "Puder";
const SNOW_LABEL = "Nysnö ett normalt år";

export function RankedResortList({
  ranked,
  files,
  range,
  seasons,
  labelId,
  isFavorite,
  onToggleFavorite,
}: RankedResortListProps) {
  const weeks = formatWeekRange(range);
  return (
    <div className="ranked">
      {/* Kolumnrubriker på desktop. Dolda för skärmläsare, varje rad har egna etiketter. */}
      <div className="ranked-head" aria-hidden="true">
        <span className="ranked-head__safety">{SAFETY_LABEL}</span>
        <span className="ranked-head__snow">{SNOW_LABEL}</span>
      </div>
      <ol className="ranked-list" aria-labelledby={labelId}>
        {ranked.map(({ resort, safety, medianCm }, index) => {
          const file = files.get(resort.id);
          return (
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
                <SeasonBar
                  safety={safety}
                  history={
                    file ? winterHistory(file, range, seasons) : undefined
                  }
                />
              </div>
              <div className="ranked-row__stats">
                <span className="ranked-row__safety">
                  <span className="ranked-row__label">{SAFETY_LABEL} </span>
                  {formatSafety(safety)}
                </span>
                <span className="ranked-row__snow">
                  <span className="ranked-row__label">Normalt </span>
                  {formatCm(medianCm)}
                  <span className="ranked-row__label">
                    {" "}
                    nysnö under {formatWeeks(range)}
                  </span>
                </span>
              </div>
              <span className="ranked-row__star">
                <FavoriteButton
                  resort={resort}
                  active={isFavorite(resort.id)}
                  onToggle={() => onToggleFavorite(resort.id)}
                />
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
