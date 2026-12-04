import type { SeasonCount, SeasonWeek, WeekProfile } from "@pudersakert/core";
import { SeasonBar } from "../../../components/SeasonBar";
import { formatCm, formatSafety } from "../../../lib/format";

interface TopWeeksProps {
  top: readonly WeekProfile[];
  seasons: SeasonCount;
  highlighted: ReadonlySet<SeasonWeek>;
}

export function TopWeeks({ top, seasons, highlighted }: TopWeeksProps) {
  if (top.length === 0) return null;
  return (
    <section aria-labelledby="topp-rubrik">
      <h2 id="topp-rubrik">Säkraste veckorna (senaste {seasons} säsongerna)</h2>
      <ol className="top-weeks" aria-labelledby="topp-rubrik">
        {top.map((profile, index) => (
          <li
            key={profile.week}
            className={
              highlighted.has(profile.week)
                ? "top-week top-week--highlight"
                : "top-week"
            }
          >
            <span className="top-week__place">{index + 1}</span>
            {highlighted.has(profile.week) ? (
              <span className="top-week__badge">Din vecka</span>
            ) : null}
            <h3 className="top-week__week">v.{profile.week}</h3>
            <SeasonBar safety={profile.safety} />
            <p className="top-week__safety">{formatSafety(profile.safety)}</p>
            <p className="top-week__median">
              median {formatCm(profile.medianCm)}
            </p>
          </li>
        ))}
      </ol>
    </section>
  );
}
