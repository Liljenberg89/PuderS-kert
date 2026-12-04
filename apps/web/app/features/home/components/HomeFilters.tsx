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
import { ChevronDown } from "lucide-react";
import { useId, useState } from "react";
import { ChipGroup } from "../../../components/ChipGroup";
import { COUNTRY_NAMES } from "../../../lib/countries";
import { formatWeeks } from "../../../lib/format";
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

/** Urvalet i kort form för knappen på mobil: "v.8 · Alla länder · 20 vintrar". */
export function filterSummary(query: HomeQuery): string {
  return [
    formatWeeks(query.range),
    query.country === null ? "Alla länder" : COUNTRY_NAMES[query.country],
    `${query.seasons} vintrar`,
    ...(query.favoritesOnly ? ["Bara favoriter"] : []),
  ].join(" · ");
}

/**
 * Filtren. Under --bp-md ligger de bakom en disclosure-knapp som visar urvalet, så att svaret och
 * listan kommer högt upp. Från --bp-md döljs knappen med CSS och filtren visas alltid. Stängt är
 * startläget både vid förrendering och första klientrendering.
 */
export function HomeFilters({ query, season, onChange }: HomeFiltersProps) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const { start, end } = query.range;
  const endWeeks = SEASON_WEEKS.slice(seasonWeekIndex(start));
  return (
    <div className="home-filters" data-open={open || undefined}>
      <button
        type="button"
        className="home-filters__toggle"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen(!open)}
      >
        <span className="home-filters__toggle-text">
          <span className="home-filters__toggle-label">
            Ändra vecka, land och period
          </span>{" "}
          {/* Mellanslaget skiljer raderna åt i knappens tillgängliga namn. */}
          <span className="home-filters__summary">{filterSummary(query)}</span>
        </span>
        <ChevronDown
          className="home-filters__toggle-icon"
          aria-hidden="true"
          strokeWidth={1.75}
        />
      </button>
      <form
        id={panelId}
        className="home-filters__panel"
        onSubmit={(event) => event.preventDefault()}
      >
        <fieldset className="home-filters__weeks">
          <legend className="filter-label">Vecka</legend>
          <WeekSelect
            label="Från"
            value={start}
            weeks={SEASON_WEEKS}
            season={season}
            onChange={(week) => {
              const range =
                makeWeekRange(week, end) ?? makeWeekRange(week, week);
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
    </div>
  );
}
