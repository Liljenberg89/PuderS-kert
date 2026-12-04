import {
  makeWeekRange,
  type ResortWeeklyFile,
  type SeasonCount,
  type SeasonWeek,
  type WeekProfile,
} from "@pudersakert/core";
import { SeasonBar } from "../../../components/SeasonBar";
import { Link } from "react-router";
import {
  ABOUT_NUMBERS_PATH,
  formatCm,
  formatSafety,
} from "../../../lib/format";
import { winterHistory } from "../../../lib/seasonHistory";

interface TopWeeksProps {
  top: readonly WeekProfile[];
  file: ResortWeeklyFile;
  seasons: SeasonCount;
  highlighted: ReadonlySet<SeasonWeek>;
}

export function TopWeeks({ top, file, seasons, highlighted }: TopWeeksProps) {
  if (top.length === 0) return null;
  return (
    <section aria-labelledby="topp-rubrik">
      <h2 id="topp-rubrik" className="top-weeks__heading">
        Säkraste veckorna
      </h2>
      <p className="top-weeks__lead">
        Veckorna som gav puder flest av de senaste {seasons} vintrarna.{" "}
        <Link to={ABOUT_NUMBERS_PATH}>Så läser du siffrorna</Link>
      </p>
      <ol className="top-weeks" aria-labelledby="topp-rubrik">
        {top.map((profile, index) => {
          const range = makeWeekRange(profile.week, profile.week)!;
          const history = winterHistory(file, range, seasons);
          const powderWinters = history
            .filter((w) => w.powder)
            .map((w) => w.season);
          return (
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
              <SeasonBar safety={profile.safety} history={history} />
              <p className="top-week__safety">
                <span className="top-week__label">Puder </span>
                {formatSafety(profile.safety)}
                {powderWinters.length > 0 ? (
                  <span className="visually-hidden">
                    {" "}
                    ({powderWinters.join(", ")})
                  </span>
                ) : null}
              </p>
              <p className="top-week__snow">
                Normalt {formatCm(profile.medianCm)} nysnö under veckan
              </p>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
