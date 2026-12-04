import type {
  Resort,
  SeasonCount,
  SeasonWeek,
  WeekProfile,
} from "@pudersakert/core";
import { Snowflake } from "lucide-react";
import { formatCm, formatSafety } from "../../../lib/format";
import { formatTemp, powderQuality } from "../../../lib/weather";

export interface TableSeries {
  resort: Resort;
  profile: readonly WeekProfile[];
}

interface WeekTableProps {
  series: readonly TableSeries[];
  seasons: SeasonCount;
  highlighted: ReadonlySet<SeasonWeek>;
}

function SafetyCell({ profile }: { profile: WeekProfile }) {
  if (profile.safety.ratio === null) {
    return (
      <td>
        –<span className="visually-hidden"> data saknas</span>
      </td>
    );
  }
  return (
    <td>
      <span className="week-table__long">
        {formatSafety(profile.safety, "count")}
      </span>
      <span className="week-table__short" aria-hidden="true">
        {formatSafety(profile.safety, "short")}
      </span>
    </td>
  );
}

/**
 * Temperatur ("−8 °C") och under den hur pudret brukar vara ("torrt", med snöflinga). Smal tabell
 * med jämförelse: "−8°", den långa formen finns kvar för skärmläsare.
 */
function WeatherCell({ profile }: { profile: WeekProfile }) {
  const quality = powderQuality(profile, profile.safety);
  if (profile.medianTempC === null && quality === null) {
    return (
      <td>
        –<span className="visually-hidden"> data saknas</span>
      </td>
    );
  }
  const temp = profile.medianTempC;
  return (
    <td className="week-table__weather">
      {temp === null ? (
        "–"
      ) : (
        <>
          <span className="week-table__long">{formatTemp(temp)}</span>
          <span className="week-table__short" aria-hidden="true">
            {formatTemp(temp, "short")}
          </span>
        </>
      )}
      {quality ? (
        <span className="week-table__quality" data-quality={quality.id}>
          {" "}
          {quality.id === "torrt" ? (
            <Snowflake
              className="week-table__icon"
              aria-hidden="true"
              strokeWidth={1.75}
            />
          ) : null}
          {quality.short}
        </span>
      ) : null}
    </td>
  );
}

export function WeekTable({ series, seasons, highlighted }: WeekTableProps) {
  const [first] = series;
  if (!first) return null;
  const compare = series.length > 1;
  return (
    <details className="week-table-details">
      <summary className="week-table-details__summary">
        Alla veckor i siffror
      </summary>
      <div
        className="week-table-scroll"
        role="region"
        aria-label="Tabell"
        tabIndex={0}
      >
        <table className="week-table">
          {/* Sammanfattningen ovanför visar rubriken. Bildtexten finns kvar för skärmläsare. */}
          <caption className="visually-hidden">
            Alla veckor i siffror, senaste {seasons} vintrarna
          </caption>
          <thead>
            {compare ? (
              <tr>
                <td />
                {series.map((s) => (
                  <th key={s.resort.id} scope="colgroup" colSpan={3}>
                    {s.resort.name}
                  </th>
                ))}
              </tr>
            ) : null}
            <tr>
              <th scope="col">Vecka</th>
              {series.map((s) => [
                <th key={`${s.resort.id}-ar`} scope="col">
                  <span className="week-table__long">Vintrar med puder</span>
                  <span className="week-table__short" aria-hidden="true">
                    Puder
                  </span>
                </th>,
                <th key={`${s.resort.id}-median`} scope="col">
                  <span className="week-table__long">Nysnö ett normalt år</span>
                  <span className="week-table__short" aria-hidden="true">
                    Nysnö
                  </span>
                </th>,
                <th key={`${s.resort.id}-temp`} scope="col">
                  <span className="week-table__long">Temperatur och puder</span>
                  <span className="week-table__short" aria-hidden="true">
                    Temp.
                  </span>
                </th>,
              ])}
            </tr>
          </thead>
          <tbody>
            {first.profile.map((row, i) => {
              const selected = highlighted.has(row.week);
              return (
                <tr
                  key={row.week}
                  className={selected ? "week-table__selected" : undefined}
                >
                  <th scope="row">
                    v.{row.week}
                    {selected ? (
                      <span className="week-table__chosen">Vald</span>
                    ) : null}
                  </th>
                  {series.map((s) => [
                    <SafetyCell
                      key={`${s.resort.id}-ar`}
                      profile={s.profile[i]!}
                    />,
                    <td key={`${s.resort.id}-median`}>
                      {formatCm(s.profile[i]!.medianCm)}
                    </td>,
                    <WeatherCell
                      key={`${s.resort.id}-temp`}
                      profile={s.profile[i]!}
                    />,
                  ])}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </details>
  );
}
