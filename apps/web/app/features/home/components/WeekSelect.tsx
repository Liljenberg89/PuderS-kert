import {
  SEASON_WEEKS,
  type SeasonStartYear,
  type SeasonWeek,
} from "@pudersakert/core";
import { ChevronDown } from "lucide-react";
import { formatWeekOption } from "../../../lib/format";

interface WeekSelectProps {
  label: string;
  value: SeasonWeek;
  weeks: readonly SeasonWeek[];
  /** Säsongen som datumen i alternativen räknas för. */
  season: SeasonStartYear;
  onChange: (week: SeasonWeek) => void;
}

export function WeekSelect({
  label,
  value,
  weeks,
  season,
  onChange,
}: WeekSelectProps) {
  const id = `vecka-${label.toLowerCase()}`;
  return (
    <div className="week-select">
      <label htmlFor={id}>{label}</label>
      <div className="select">
        <select
          id={id}
          value={value}
          onChange={(event) => {
            const week = SEASON_WEEKS.find(
              (w) => String(w) === event.target.value,
            );
            if (week !== undefined) onChange(week);
          }}
        >
          {weeks.map((week) => (
            <option key={week} value={week}>
              {formatWeekOption(season, week)}
            </option>
          ))}
        </select>
        <ChevronDown
          className="select__icon"
          aria-hidden="true"
          strokeWidth={1.75}
        />
      </div>
    </div>
  );
}
