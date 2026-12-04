import type { Safety, Weather } from "@pudersakert/core";
import { Snowflake } from "lucide-react";
import { formatTypicalTemp, powderQuality } from "../lib/weather";
import "./WeatherNote.css";

interface WeatherNoteProps {
  weather: Weather;
  /** Antalet vintrar med puder avgör om det finns nog underlag för att säga något om pudret. */
  safety: Pick<Safety, "hits">;
  className?: string;
}

/**
 * Komplement till chansen: "Normalt −8 °C · Oftast torrt puder". Torrt puder får en
 * snöflinga som markering, men ordet bär alltid betydelsen. Saknas båda värdena ritas inget.
 */
export function WeatherNote({ weather, safety, className }: WeatherNoteProps) {
  const temp = formatTypicalTemp(weather.medianTempC);
  const quality = powderQuality(weather, safety);
  if (temp === null && quality === null) return null;
  return (
    <span className={className ? `weather-note ${className}` : "weather-note"}>
      {temp !== null ? (
        <span className="weather-note__temp">{temp}</span>
      ) : null}
      {temp !== null && quality !== null ? (
        <>
          {" "}
          <span className="weather-note__sep" aria-hidden="true">
            ·
          </span>
        </>
      ) : null}
      {quality !== null ? (
        <>
          {" "}
          <span className="weather-note__quality" data-quality={quality.id}>
            {quality.id === "torrt" ? (
              <Snowflake
                className="weather-note__icon"
                aria-hidden="true"
                strokeWidth={1.75}
              />
            ) : null}
            {quality.label}
          </span>
        </>
      ) : null}
    </span>
  );
}
