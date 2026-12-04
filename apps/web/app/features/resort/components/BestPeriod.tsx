import {
  bestPeriods,
  CHANCE_LEVELS,
  powderSafety,
  seasonWeekIndex,
  weather,
  type ResortWeeklyFile,
  type SeasonCount,
  type SeasonStartYear,
  type WeekProfile,
  type WeekRange,
} from "@pudersakert/core";
import { Fragment } from "react";
import { Link } from "react-router";
import { SeasonBar } from "../../../components/SeasonBar";
import { WeatherNote } from "../../../components/WeatherNote";
import { chanceOf } from "../../../lib/chance";
import {
  ABOUT_NUMBERS_PATH,
  formatList,
  formatPercent,
  formatRangeDates,
  formatSafety,
  formatSeasonTime,
  formatWeeks,
} from "../../../lib/format";
import { winterHistory } from "../../../lib/seasonHistory";
import { SeasonCalendar } from "./SeasonCalendar";

interface BestPeriodProps {
  file: ResortWeeklyFile;
  profile: readonly WeekProfile[];
  seasons: SeasonCount;
  /** Säsongen som datumen räknas för. */
  season: SeasonStartYear;
  /** Veckan från ?v=, om besökaren kom från rankingen. */
  highlight: WeekRange | null;
}

const sameRange = (a: WeekRange, b: WeekRange) =>
  a.start === b.start && a.end === b.end;

/**
 * En rad med veckorna, vinter för vinter (äldst till vänster, vinterns namn som title), nivån och
 * under den temperaturen och hur pudret brukar vara.
 */
function PeriodRow({
  label,
  range,
  file,
  seasons,
  season,
  current,
}: {
  label: string;
  range: WeekRange;
  file: ResortWeeklyFile;
  seasons: SeasonCount;
  season: SeasonStartYear;
  current?: boolean;
}) {
  const safety = powderSafety(file, range, seasons);
  const level = chanceOf(safety);
  const history = winterHistory(file, range, seasons);
  const powderWinters = history.filter((w) => w.powder).map((w) => w.season);
  return (
    <li
      className={current ? "best-row best-row--current" : "best-row"}
      data-chance={level?.id}
    >
      <span className="best-row__weeks">
        {label}{" "}
        <span className="best-row__dates">
          {formatRangeDates(season, range)}
        </span>
      </span>
      <span className="best-row__bar">
        <SeasonBar safety={safety} history={history} />
      </span>{" "}
      <span className="best-row__stats">
        {level ? <span className="best-row__level">{level.label}</span> : null}{" "}
        <span className="best-row__count">
          {level ? "puder " : null}
          {formatSafety(safety)}
          {powderWinters.length > 0 ? (
            <span className="visually-hidden">
              {" "}
              ({powderWinters.join(", ")})
            </span>
          ) : null}
        </span>
      </span>{" "}
      <WeatherNote
        className="best-row__weather"
        weather={weather(file, range, seasons)}
        safety={safety}
      />
    </li>
  );
}

/**
 * Ortsidans svar: säsongens bästa perioder i en mening, med vinter-för-vinter-rader under och
 * kalenderremsan över hela säsongen.
 */
export function BestPeriod({
  file,
  profile,
  seasons,
  season,
  highlight,
}: BestPeriodProps) {
  const periods = bestPeriods(profile);
  const top = periods[0]
    ? CHANCE_LEVELS.find((l) => l.id === periods[0]!.level)
    : undefined;
  const small = CHANCE_LEVELS.find((l) => l.id === "sma")!;
  // I tidsordning i meningen och raderna, så att de läses som en kalender.
  const ranges = periods
    .map((p) => p.range)
    .sort((a, b) => seasonWeekIndex(a.start) - seasonWeekIndex(b.start));
  const showHighlight =
    highlight !== null && !ranges.some((r) => sameRange(r, highlight));
  return (
    <section className="best-period" aria-labelledby="basta-period">
      <h2 id="basta-period" className="best-period__label">
        Bästa period
      </h2>
      {top ? (
        <>
          <p className="best-period__answer">
            Bäst chans{" "}
            {/* Varje period hålls ihop, så att "v.1–2" inte bryts efter tankstrecket. */}
            {ranges.map((range, i) => (
              <Fragment key={formatWeeks(range)}>
                {i === 0 ? "" : i === ranges.length - 1 ? " och " : ", "}
                <span className="best-period__weeks">{formatWeeks(range)}</span>
              </Fragment>
            ))}{" "}
            <span className="best-period__time">
              ({formatList(ranges.map((r) => formatSeasonTime(season, r)))})
            </span>
          </p>
          <p className="best-period__note">
            {top.label} under{" "}
            {periods.length === 1 && ranges[0]!.start === ranges[0]!.end
              ? "den veckan"
              : "de veckorna"}
            , räknat på de senaste {seasons} vintrarna.{" "}
            <Link to={ABOUT_NUMBERS_PATH}>Så läser du siffrorna</Link>
          </p>
        </>
      ) : (
        <p className="best-period__answer best-period__answer--none">
          Ingen vecka sticker ut här. Varje vecka har gett puder färre än{" "}
          {formatPercent(small.min)} av de senaste {seasons} vintrarna.
        </p>
      )}
      {ranges.length > 0 || showHighlight ? (
        <ul className="best-rows">
          {ranges.map((range) => (
            <PeriodRow
              key={formatWeeks(range)}
              label={
                highlight !== null && sameRange(range, highlight)
                  ? `Din vecka ${formatWeeks(range)}`
                  : formatWeeks(range)
              }
              range={range}
              file={file}
              seasons={seasons}
              season={season}
              current={highlight !== null && sameRange(range, highlight)}
            />
          ))}
          {showHighlight ? (
            <PeriodRow
              label={`Din vecka ${formatWeeks(highlight)}`}
              range={highlight}
              file={file}
              seasons={seasons}
              season={season}
              current
            />
          ) : null}
        </ul>
      ) : null}
      <SeasonCalendar profile={profile} season={season} highlight={highlight} />
    </section>
  );
}
