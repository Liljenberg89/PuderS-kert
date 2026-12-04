import { SEASON_WEEKS, type SeasonWeek } from "@pudersakert/core";
import { ChevronDown } from "lucide-react";

interface WeekSelectProps {
  label: string;
  value: SeasonWeek;
  weeks: readonly SeasonWeek[];
  onChange: (week: SeasonWeek) => void;
}

export function WeekSelect({ label, value, weeks, onChange }: WeekSelectProps) {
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
              v.{week}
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
