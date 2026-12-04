import type { Safety } from "@pudersakert/core";
import { chanceOf } from "../lib/chance";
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
 * Årsstapeln: ett segment per vinter, fyllt för vintrar med puder. Fyllningens färg följer
 * chansnivån. Dekorativ (aria-hidden): nivån i ord och "X av N vintrar" bredvid bär informationen.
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
  const level = chanceOf(safety);
  const winters: readonly SegmentWinter[] =
    history && history.length === safety.seasons
      ? history
      : Array.from({ length: safety.seasons }, (_, i) => ({
          powder: i < safety.hits,
        }));
  return (
    <span className="season-bar" data-level={level?.id} aria-hidden="true">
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
