import type { Resort, SeasonWeek, WeekProfile } from "@pudersakert/core";
import { useState, type CSSProperties, type KeyboardEvent } from "react";
import { WeatherNote } from "../../../components/WeatherNote";
import { chanceOf } from "../../../lib/chance";
import { formatCm, formatSafety } from "../../../lib/format";
import { ChartSvg, NEW_YEAR_INDEX } from "./ChartSvg";
import "./WeekChart.css";

export interface ChartSeries {
  resort: Resort;
  profile: readonly WeekProfile[];
}

interface WeekChartProps {
  main: ChartSeries;
  compare: ChartSeries | null;
  highlighted: ReadonlySet<SeasonWeek>;
  seasons: number;
}

const percent = (x: number) => `${x}%`;

/** Y-axeln i ord i stället för procent: andelen vintrar, oavsett om perioden är 5, 10 eller 20. */
const Y_LABELS = [
  { pct: 100, label: "alla" },
  { pct: 50, label: "hälften" },
  { pct: 0, label: "inga" },
] as const;

function Tooltip({
  index,
  main,
  compare,
}: {
  index: number;
  main: ChartSeries;
  compare: ChartSeries | null;
}) {
  const rows = compare ? [main, compare] : [main];
  return (
    <div
      className="week-chart__tooltip"
      style={
        {
          "--x": percent(((index + 0.5) / main.profile.length) * 100),
        } as CSSProperties
      }
    >
      <p className="week-chart__tooltip-week">v.{main.profile[index]!.week}</p>
      <ul>
        {rows.map((series, s) => {
          const p = series.profile[index]!;
          const level = chanceOf(p.safety);
          return (
            <li key={series.resort.id}>
              <span
                className={
                  s === 0
                    ? "week-chart__symbol"
                    : "week-chart__symbol week-chart__symbol--compare"
                }
                aria-hidden="true"
              >
                {s === 0 ? "■" : "◆"}
              </span>
              <span className="week-chart__tooltip-name">
                {series.resort.name}
              </span>{" "}
              <span className="week-chart__tooltip-values">
                {level ? (
                  <span
                    className="week-chart__tooltip-level"
                    data-chance={level.id}
                  >
                    {/* Färgrutan bara för huvudorten: jämförelsen ritas som linje, inte stapel. */}
                    {s === 0 ? (
                      <span className="chance-swatch" aria-hidden="true" />
                    ) : null}
                    {level.label}
                  </span>
                ) : null}{" "}
                Puder {formatSafety(p.safety)}{" "}
                <span className="week-chart__tooltip-snow">
                  Normalt {formatCm(p.medianCm)} nysnö under veckan
                </span>{" "}
                <WeatherNote
                  className="week-chart__tooltip-weather"
                  weather={p}
                  safety={p.safety}
                />
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function WeekChart({
  main,
  compare,
  highlighted,
  seasons,
}: WeekChartProps) {
  const weeks = main.profile.map((p) => p.week);
  const highlightIndexes = weeks.flatMap((w, i) =>
    highlighted.has(w) ? [i] : [],
  );
  const initial = highlightIndexes[0] ?? null;
  const [active, setActive] = useState<number | null>(initial);
  const last = weeks.length - 1;

  function onKeyDown(event: KeyboardEvent) {
    const from = active ?? -1;
    const next: Record<string, number | null> = {
      ArrowRight: Math.min(last, from + 1),
      ArrowLeft: active === null ? 0 : Math.max(0, from - 1),
      Home: 0,
      End: last,
      Escape: null,
    };
    if (!(event.key in next)) return;
    event.preventDefault();
    setActive(next[event.key]!);
  }

  return (
    <figure className="week-chart" aria-labelledby="diagram-rubrik">
      <figcaption>
        <h2 id="diagram-rubrik">Vintrar med puder, vecka för vecka</h2>
        <p className="week-chart__legend">
          <span>
            <span className="week-chart__symbol" aria-hidden="true">
              ■
            </span>{" "}
            {main.resort.name}
          </span>
          {compare ? (
            <span>
              <span
                className="week-chart__symbol week-chart__symbol--compare"
                aria-hidden="true"
              >
                ◆──
              </span>{" "}
              {compare.resort.name}
            </span>
          ) : null}
          <span className="week-chart__period">
            Stapelns höjd: hur många av de senaste {seasons} vintrarna som gav
            puder den veckan
          </span>
        </p>
      </figcaption>
      <div
        className="week-chart__frame"
        role="group"
        tabIndex={0}
        aria-label="Diagram. Byt vecka med vänster- och högerpil. Samma data finns i tabellen nedan."
        onKeyDown={onKeyDown}
      >
        <div className="week-chart__y" aria-hidden="true">
          {Y_LABELS.map(({ pct, label }) => (
            <span key={pct} style={{ top: percent(100 - pct) }}>
              {label}
            </span>
          ))}
        </div>
        <div
          className="week-chart__plot"
          onMouseLeave={() => setActive(initial)}
        >
          <ChartSvg
            main={main.profile}
            compare={compare?.profile ?? null}
            highlighted={highlightIndexes}
          />
          {compare
            ? compare.profile.map((p, i) =>
                p.safety.ratio === null ? null : (
                  <span
                    key={p.week}
                    className="week-chart__diamond"
                    aria-hidden="true"
                    style={{
                      left: percent(((i + 0.5) / weeks.length) * 100),
                      top: percent(100 - p.safety.ratio * 100),
                    }}
                  />
                ),
              )
            : null}
          <div className="week-chart__hits" aria-hidden="true">
            {weeks.map((week, i) => (
              <div
                key={week}
                onMouseEnter={() => setActive(i)}
                onClick={() => setActive(i)}
              />
            ))}
          </div>
          <span
            className="week-chart__new-year-label"
            aria-hidden="true"
            style={{ left: percent((NEW_YEAR_INDEX / weeks.length) * 100) }}
          >
            nyår
          </span>
        </div>
        <div className="week-chart__x" aria-hidden="true">
          {weeks.map((week, i) => {
            const classes = ["week-chart__label"];
            if (i % 4 === 0) classes.push("week-chart__label--every4");
            if (i % 2 === 0) classes.push("week-chart__label--every2");
            if (highlighted.has(week))
              classes.push("week-chart__label--highlight");
            return (
              <span key={week} className={classes.join(" ")}>
                {week}
                {highlighted.has(week) ? (
                  <span className="week-chart__marker">▲</span>
                ) : null}
              </span>
            );
          })}
        </div>
        <div className="week-chart__readout">
          {active === null ? (
            <p className="week-chart__hint" aria-hidden="true">
              Peka eller tryck på en vecka för att se siffrorna.
            </p>
          ) : null}
          <div
            className="week-chart__live"
            aria-live="polite"
            data-testid="chart-live"
          >
            {active === null ? null : (
              <Tooltip index={active} main={main} compare={compare} />
            )}
          </div>
        </div>
      </div>
    </figure>
  );
}
