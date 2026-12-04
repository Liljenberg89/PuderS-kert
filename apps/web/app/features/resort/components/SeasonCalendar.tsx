import {
  addDays,
  CHANCE_LEVELS,
  weekDates,
  weeksInRange,
  type SeasonStartYear,
  type WeekProfile,
  type WeekRange,
} from "@pudersakert/core";
import { Fragment } from "react";
import { chanceOf, levelRuns } from "../../../lib/chance";
import {
  formatChanceLimits,
  formatRangeDates,
  formatSafety,
  formatWeeks,
  shortMonth,
} from "../../../lib/format";

interface SeasonCalendarProps {
  profile: readonly WeekProfile[];
  season: SeasonStartYear;
  highlight: WeekRange | null;
}

/** Var fjärde vecka får nummer under remsan (40, 44 … 16), som i diagrammet. */
const WEEK_LABEL_EVERY = 4;

/** Månaden en vecka hör till: den som veckans torsdag ligger i. */
function monthOf(season: SeasonStartYear, profile: WeekProfile): string {
  return shortMonth(addDays(weekDates(season, profile.week).first, 3));
}

/**
 * Kalenderremsa över hela säsongen: en ruta per vecka med nivåns färg, veckonummer och månader
 * under. Remsan är dekorativ (aria-hidden). Förklaringen under den listar veckorna per nivå i ord,
 * så att samma information finns i text.
 */
export function SeasonCalendar({
  profile,
  season,
  highlight,
}: SeasonCalendarProps) {
  const highlighted = new Set(highlight ? weeksInRange(highlight) : []);
  const runs = levelRuns(profile);
  const months = profile.flatMap((p, i) => {
    const month = monthOf(season, p);
    const previous = i > 0 ? monthOf(season, profile[i - 1]!) : null;
    return month === previous ? [] : [{ month, column: i + 1 }];
  });
  const missing = runs.get(null) ?? [];
  return (
    <div className="season-calendar">
      <h3 className="season-calendar__heading">
        Hela säsongen, vecka för vecka
      </h3>
      <div className="season-calendar__strip" aria-hidden="true">
        {profile.map((p) => {
          const level = chanceOf(p.safety);
          const range = { start: p.week, end: p.week };
          return (
            <span
              key={p.week}
              className={
                level
                  ? "season-calendar__cell"
                  : "season-calendar__cell season-calendar__cell--none"
              }
              data-chance={level?.id}
              title={`${formatWeeks(range)} (${formatRangeDates(season, range)}): ${
                level
                  ? `${level.label}, puder ${formatSafety(p.safety)}`
                  : "data saknas"
              }`}
            />
          );
        })}
        {profile.map((p, i) =>
          i % WEEK_LABEL_EVERY === 0 || highlighted.has(p.week) ? (
            <span
              key={`v${p.week}`}
              className={
                highlighted.has(p.week)
                  ? "season-calendar__week season-calendar__week--highlight"
                  : "season-calendar__week"
              }
              style={{ gridColumn: i + 1 }}
            >
              {highlighted.has(p.week) ? (
                <span className="season-calendar__marker">▲</span>
              ) : null}
              {p.week}
            </span>
          ) : null,
        )}
        {months.map(({ month, column }) => (
          <span
            key={month}
            className="season-calendar__month"
            style={{ gridColumn: `${column} / span 3` }}
          >
            {month}
          </span>
        ))}
      </div>
      <ul className="season-calendar__key">
        {CHANCE_LEVELS.map((level) => {
          const weeks = runs.get(level.id) ?? [];
          return (
            <li key={level.id} data-chance={level.id}>
              <span className="chance-swatch" aria-hidden="true" />
              <span>
                <span className="season-calendar__level">{level.label}</span>{" "}
                <span className="season-calendar__limits">
                  ({formatChanceLimits(level)})
                </span>
                :{" "}
                {weeks.length > 0 ? <WeekList ranges={weeks} /> : "inga veckor"}
              </span>
            </li>
          );
        })}
        {missing.length > 0 ? (
          <li>
            <span
              className="chance-swatch season-calendar__swatch-none"
              aria-hidden="true"
            />
            <span>
              <span className="season-calendar__level">Data saknas</span>:{" "}
              <WeekList ranges={missing} />
            </span>
          </li>
        ) : null}
      </ul>
    </div>
  );
}

/** Veckor och perioder kommaseparerade. En period som "v.50–52" bryts aldrig mitt i. */
function WeekList({ ranges }: { ranges: readonly WeekRange[] }) {
  return ranges.map((range, i) => (
    <Fragment key={formatWeeks(range)}>
      {i > 0 ? ", " : null}
      <span className="season-calendar__weeks">{formatWeeks(range)}</span>
    </Fragment>
  ));
}
