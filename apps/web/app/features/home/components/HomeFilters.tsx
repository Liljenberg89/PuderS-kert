import {
  COUNTRIES,
  makeWeekRange,
  SEASON_COUNTS,
  SEASON_WEEKS,
  seasonWeekIndex,
  type Country,
  type HomeQuery,
  type SeasonCount,
  type SeasonStartYear,
} from "@pudersakert/core";
import { ChipGroup } from "../../../components/ChipGroup";
import { COUNTRY_NAMES } from "../../../lib/countries";
import { WeekSelect } from "./WeekSelect";
import "./HomeFilters.css";

interface HomeFiltersProps {
  query: HomeQuery;
  /** Säsongen som veckornas datum räknas för. */
  season: SeasonStartYear;
  onChange: (next: Partial<HomeQuery>) => void;
}

const ALL = "alla";
const countryOptions = [
  { value: ALL, label: "Alla" },
  ...COUNTRIES.map((country) => ({
    value: country,
    label: COUNTRY_NAMES[country],
  })),
];
const seasonOptions = SEASON_COUNTS.map((count) => ({
  value: String(count),
  label: String(count),
}));

export function HomeFilters({ query, season, onChange }: HomeFiltersProps) {
  const { start, end } = query.range;
  const endWeeks = SEASON_WEEKS.slice(seasonWeekIndex(start));
  return (
    <form className="home-filters" onSubmit={(event) => event.preventDefault()}>
      <fieldset className="home-filters__weeks">
        <legend className="filter-label">Vecka</legend>
        <WeekSelect
          label="Från"
          value={start}
          weeks={SEASON_WEEKS}
          season={season}
          onChange={(week) => {
            const range = makeWeekRange(week, end) ?? makeWeekRange(week, week);
            if (range) onChange({ range });
          }}
        />
        <WeekSelect
          label="Till"
          value={end}
          weeks={endWeeks}
          season={season}
          onChange={(week) => {
            const range = makeWeekRange(start, week);
            if (range) onChange({ range });
          }}
        />
      </fieldset>
      <ChipGroup
        legend="Land"
        name="land"
        options={countryOptions}
        value={query.country ?? ALL}
        onChange={(value) =>
          onChange({ country: value === ALL ? null : (value as Country) })
        }
      />
      <ChipGroup
        legend="Period"
        name="ar"
        options={seasonOptions}
        value={String(query.seasons)}
        suffix="vintrar"
        onChange={(value) =>
          onChange({ seasons: Number(value) as SeasonCount })
        }
      />
      <label className="home-filters__favorites">
        <input
          type="checkbox"
          checked={query.favoritesOnly}
          onChange={(event) =>
            onChange({ favoritesOnly: event.target.checked })
          }
        />
        Bara mina favoriter
      </label>
    </form>
  );
}
