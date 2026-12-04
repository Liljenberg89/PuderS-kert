import type { WeekProfile } from "@pudersakert/core";
import { safetyStep } from "../../../lib/format";

interface ChartSvgProps {
  main: readonly WeekProfile[];
  compare: readonly WeekProfile[] | null;
  highlighted: readonly number[];
}

const H = 100;
/** Index för v.1 i SEASON_WEEKS. Nyårslinjen ritas före den. */
export const NEW_YEAR_INDEX = 13;

/** Sammanhängande delar av jämförelseserien. Veckor utan data bryter linjen. */
function compareSegments(compare: readonly WeekProfile[]): string[] {
  const segments: string[][] = [[]];
  compare.forEach((p, i) => {
    if (p.safety.ratio === null) segments.push([]);
    else segments.at(-1)!.push(`${i + 0.5},${H - p.safety.ratio * H}`);
  });
  return segments.filter((s) => s.length > 1).map((s) => s.join(" "));
}

function Bar({ profile, index }: { profile: WeekProfile; index: number }) {
  const { ratio } = profile.safety;
  if (ratio === null) {
    return (
      <rect
        className="week-chart__missing"
        x={index + 0.15}
        y={0}
        width={0.7}
        height={H}
      />
    );
  }
  if (ratio === 0) {
    return (
      <line
        className="week-chart__zero"
        x1={index + 0.15}
        x2={index + 0.85}
        y1={H}
        y2={H}
      />
    );
  }
  return (
    <rect
      className={`week-chart__bar week-chart__bar--${safetyStep(ratio)}`}
      x={index + 0.15}
      y={H - ratio * H}
      width={0.7}
      height={ratio * H}
    />
  );
}

/** Staplar, stödlinjer, markering och jämförelselinje. Skalas fritt i bredd, så linjer har fast tjocklek. */
export function ChartSvg({ main, compare, highlighted }: ChartSvgProps) {
  return (
    <svg
      className="week-chart__svg"
      viewBox={`0 0 ${main.length} ${H}`}
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
    >
      {highlighted.map((i) => (
        <rect
          key={`hl-${i}`}
          className="week-chart__band"
          x={i}
          y={0}
          width={1}
          height={H}
        />
      ))}
      {[0, 25, 50, 75, 100].map((pct) => (
        <line
          key={pct}
          className={
            pct % 50 === 0
              ? "week-chart__grid"
              : "week-chart__grid week-chart__grid--minor"
          }
          x1={0}
          x2={main.length}
          y1={H - pct}
          y2={H - pct}
        />
      ))}
      <line
        className="week-chart__new-year"
        x1={NEW_YEAR_INDEX}
        x2={NEW_YEAR_INDEX}
        y1={0}
        y2={H}
      />
      {main.map((profile, i) => (
        <Bar key={profile.week} profile={profile} index={i} />
      ))}
      {compare
        ? compareSegments(compare).map((points) => (
            <g key={points}>
              <polyline className="week-chart__compare-halo" points={points} />
              <polyline className="week-chart__compare" points={points} />
            </g>
          ))
        : null}
    </svg>
  );
}
