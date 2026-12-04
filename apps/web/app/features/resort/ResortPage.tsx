import {
  formatWeekRange,
  SEASON_COUNTS,
  topWeeks,
  weeklyProfile,
  weeksInRange,
  type Resort,
  type ResortWeeklyFile,
  type SeasonCount,
} from "@pudersakert/core";
import { ArrowLeft } from "lucide-react";
import { Link } from "react-router";
import { ChipGroup } from "../../components/ChipGroup";
import { FavoriteButton } from "../../components/FavoriteButton";
import { COUNTRY_NAMES } from "../../lib/countries";
import { useFavorites } from "../../lib/favorites";
import { formatWeeks } from "../../lib/format";
import { ResortFacts } from "./components/ResortFacts";
import { TopWeeks } from "./components/TopWeeks";
import { WeekTable } from "./components/WeekTable";
import { useResortQuery } from "./useResortQuery";
import "./ResortPage.css";

interface ResortPageProps {
  resort: Resort;
  files: ReadonlyMap<string, ResortWeeklyFile>;
}

const seasonOptions = SEASON_COUNTS.map((count) => ({
  value: String(count),
  label: String(count),
}));

export function ResortPage({ resort, files }: ResortPageProps) {
  const [query, update] = useResortQuery(resort.id);
  const favorites = useFavorites();
  const file = files.get(resort.id);
  const highlighted = new Set(
    query.highlight ? weeksInRange(query.highlight) : [],
  );
  const profile = file ? weeklyProfile(file, query.seasons) : [];
  const top = topWeeks(profile);
  const active = favorites.isFavorite(resort.id);

  return (
    <div className="page resort-page">
      <p className="resort-page__back">
        <Link
          to={query.highlight ? `/?v=${formatWeekRange(query.highlight)}` : "/"}
        >
          <ArrowLeft
            className="icon icon--inline"
            aria-hidden="true"
            strokeWidth={1.75}
          />{" "}
          Alla orter
          {query.highlight ? ` (${formatWeeks(query.highlight)})` : ""}
        </Link>
      </p>
      <header className="resort-page__header">
        <div>
          <h1>{resort.name}</h1>
          <p className="resort-page__place">
            {COUNTRY_NAMES[resort.country]} · {resort.region}
          </p>
        </div>
        <span className="resort-page__favorite">
          <FavoriteButton
            resort={resort}
            active={active}
            onToggle={() => favorites.toggle(resort.id)}
            label={active ? "Sparad som favorit" : "Spara som favorit"}
          />
        </span>
      </header>
      <ResortFacts resort={resort} />
      {file ? (
        <>
          <ChipGroup
            legend="Period"
            name="ar"
            options={seasonOptions}
            value={String(query.seasons)}
            suffix="år"
            onChange={(value) =>
              update({ seasons: Number(value) as SeasonCount })
            }
          />
          <TopWeeks
            top={top}
            seasons={query.seasons}
            highlighted={highlighted}
          />
          <WeekTable
            series={[{ resort, profile }]}
            seasons={query.seasons}
            highlighted={highlighted}
            topPlaces={new Map(top.map((p, i) => [p.week, i + 1]))}
          />
        </>
      ) : (
        <p>Data saknas för den här orten än.</p>
      )}
    </div>
  );
}
