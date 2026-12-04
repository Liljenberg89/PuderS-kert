import type {
  Resort,
  SeasonCount,
  SeasonWeek,
  WeekProfile,
} from "@pudersakert/core";
import { formatCm, formatSafety } from "../../../lib/format";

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
                  <th key={s.resort.id} scope="colgroup" colSpan={2}>
                    {s.resort.name}
                  </th>
                ))}
              </tr>
            ) : null}
            <tr>
              <th scope="col">Vecka</th>
              {series.map((s) => [
                <th key={`${s.resort.id}-ar`} scope="col">
                  Vintrar med puder
                </th>,
                <th key={`${s.resort.id}-median`} scope="col">
                  Nysnö ett normalt år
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
