import { SeasonBar } from "../../../components/SeasonBar";
import "./SeasonBarKey.css";

const EXAMPLE = { hits: 8, seasons: 10, ratio: 0.8 } as const;

/** Teckenförklaring under rankingens rubrik: hur årsstapeln läses. */
export function SeasonBarKey() {
  return (
    <p className="season-bar-key">
      <span className="season-bar-key__bar">
        <SeasonBar safety={EXAMPLE} />
      </span>
      <span>
        <strong>8 av 10 år</strong> betyder minst en puderdag den veckan i 8 av
        de 10 senaste vintrarna.
      </span>
    </p>
  );
}
