import type { Safety } from "@pudersakert/core";
import { safetyStep } from "../lib/format";
import "./SeasonBar.css";

interface SeasonBarProps {
  safety: Safety;
  /** Antal segment när data saknas. */
  placeholderCount?: number;
}

/**
 * Årsstapeln: ett segment per säsong, fyllda för säsonger med puder. Dekorativ (aria-hidden),
 * texten "X av N år" bredvid bär informationen.
 */
export function SeasonBar({ safety, placeholderCount = 10 }: SeasonBarProps) {
  if (safety.ratio === null) {
    return (
      <span className="season-bar season-bar--none" aria-hidden="true">
        {Array.from({ length: placeholderCount }, (_, i) => (
          <span key={i} className="season-bar__segment" />
        ))}
      </span>
    );
  }
  const step = safetyStep(safety.ratio);
  return (
    <span className="season-bar" data-step={step} aria-hidden="true">
      {Array.from({ length: safety.seasons }, (_, i) => (
        <span
          key={i}
          className={
            i < safety.hits
              ? "season-bar__segment season-bar__segment--hit"
              : "season-bar__segment"
          }
        />
      ))}
    </span>
  );
}
