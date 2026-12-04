import {
  formatWeekRange,
  getResort,
  SEASON_COUNTS,
  weeklyProfile,
  weeksInRange,
  type Resort,
  type ResortWeeklyFile,
  type SeasonCount,
  type SeasonStartYear,
} from "@pudersakert/core";
import { ArrowLeft } from "lucide-react";
import { Link } from "react-router";
import { ChipGroup } from "../../components/ChipGroup";
import { FavoriteButton } from "../../components/FavoriteButton";
import { COUNTRY_NAMES } from "../../lib/countries";
import { useFavorites } from "../../lib/favorites";
import { formatWeeks } from "../../lib/format";
import { BestPeriod } from "./components/BestPeriod";
import { CompareSelect } from "./components/CompareSelect";
import { ResortFacts } from "./components/ResortFacts";
import { WeekChart } from "./components/WeekChart";
import { WeekTable } from "./components/WeekTable";
import { useResortQuery } from "./useResortQuery";
import "./ResortPage.css";

interface ResortPageProps {
  resort: Resort;
  files: ReadonlyMap<string, ResortWeeklyFile>;
  /** Säsongen som veckornas datum räknas för (se calendarSeason). */
  season: SeasonStartYear;
}

const seasonOptions = SEASON_COUNTS.map((count) => ({
  value: String(count),
  label: String(count),
}));

export function ResortPage({ resort, files, season }: ResortPageProps) {
  const [query, update] = useResortQuery(resort.id);
  const favorites = useFavorites();
  const file = files.get(resort.id);
  const highlighted = new Set(
    query.highlight ? weeksInRange(query.highlight) : [],
  );
  const profile = file ? weeklyProfile(file, query.seasons) : [];
  const active = favorites.isFavorite(resort.id);
  const compareResort = query.compareId
    ? getResort(query.compareId)
    : undefined;
  const compareFile = query.compareId ? files.get(query.compareId) : undefined;
  const compare =
    compareResort && compareFile
      ? {
          resort: compareResort,
          profile: weeklyProfile(compareFile, query.seasons),
        }
      : null;
  const main = { resort, profile };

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
      {file ? (
        <>
          <BestPeriod
            file={file}
            profile={profile}
            seasons={query.seasons}
            season={season}
            highlight={query.highlight}
          />
          <ResortFacts resort={resort} />
          <div className="resort-page__controls">
            <ChipGroup
              legend="Period"
              name="ar"
              options={seasonOptions}
              value={String(query.seasons)}
              suffix="vintrar"
              onChange={(value) =>
                update({ seasons: Number(value) as SeasonCount })
              }
            />
            <CompareSelect
              self={resort}
              value={query.compareId}
              onChange={(compareId) => update({ compareId })}
            />
          </div>
          <WeekChart
            key={query.highlight ? formatWeekRange(query.highlight) : "ingen"}
            main={main}
            compare={compare}
            highlighted={highlighted}
            seasons={query.seasons}
          />
          <WeekTable
            series={compare ? [main, compare] : [main]}
            seasons={query.seasons}
            highlighted={highlighted}
          />
        </>
      ) : (
        <>
          <ResortFacts resort={resort} />
          <p>Data saknas för den här orten än.</p>
        </>
      )}
    </div>
  );
}
