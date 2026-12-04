import type { Safety } from "@pudersakert/core";
import { safetyStep } from "../lib/format";
import "./SeasonBar.css";

interface SeasonBarProps {
  safety: Safety;
  /**
   * Vinter för vinter, äldst först. Med den står segmenten i tidsordning och varje segment har
   * vinterns namn som `title`. Utan den fylls de första `hits` segmenten från vänster.
   */
  history?: readonly SegmentWinter[];
  /** Antal segment när data saknas. */
  placeholderCount?: number;
}

/** Ett segment. Utan `season` (t.ex. i teckenförklaringens exempel) får segmentet ingen etikett. */
interface SegmentWinter {
  season?: string;
  powder: boolean;
}

function winterTitle({ season, powder }: SegmentWinter): string | undefined {
  return season ? `${season}: ${powder ? "puder" : "inget puder"}` : undefined;
}

/**
 * Årsstapeln: ett segment per vinter, fyllt för vintrar med puder. Dekorativ (aria-hidden),
 * texten "X av N vintrar" bredvid bär informationen.
 */
export function SeasonBar({
  safety,
  history,
  placeholderCount = 10,
}: SeasonBarProps) {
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
  const winters: readonly SegmentWinter[] =
    history && history.length === safety.seasons
      ? history
      : Array.from({ length: safety.seasons }, (_, i) => ({
          powder: i < safety.hits,
        }));
  return (
    <span className="season-bar" data-step={step} aria-hidden="true">
      {winters.map((winter, i) => (
        <span
          key={winter.season ?? i}
          title={winterTitle(winter)}
          className={
            winter.powder
              ? "season-bar__segment season-bar__segment--hit"
              : "season-bar__segment"
          }
        />
      ))}
    </span>
  );
}
