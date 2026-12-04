import {
  formatWeekRange,
  type RankedResort,
  type WeekRange,
} from "@pudersakert/core";
import { chanceOf } from "../../../lib/chance";
import { formatWeeks } from "../../../lib/format";
import { RankedResortRow } from "./RankedResortRow";
import "./RankedResortList.css";

interface RankedResortListProps {
  ranked: readonly RankedResort[];
  range: WeekRange;
  labelId: string;
  isFavorite: (id: string) => boolean;
  onToggleFavorite: (id: string) => void;
}

/** Orter under "små chanser" (eller utan data). De står sist, eftersom listan är sorterad på andel. */
function isRare(item: RankedResort): boolean {
  const level = chanceOf(item.safety);
  return level === null || level.id === "nastan-aldrig";
}

/** "Visa 12 orter där v.8 nästan aldrig gett puder", anpassat för en ort och för intervall. */
function rareText(count: number, range: WeekRange): string {
  const resorts = count === 1 ? "1 ort" : `${count} orter`;
  const tail = range.start === range.end ? "" : " någon av veckorna";
  return `${resorts} där ${formatWeeks(range)} nästan aldrig gett puder${tail}`;
}

export function RankedResortList({
  ranked,
  range,
  labelId,
  isFavorite,
  onToggleFavorite,
}: RankedResortListProps) {
  const weeksParam = formatWeekRange(range);
  const weeksText = formatWeeks(range);
  const firstRare = ranked.findIndex(isRare);
  // Fäll bara ihop när det finns något ovanför. Når ingen ort "små chanser" visas alla.
  const split = firstRare > 0 ? firstRare : ranked.length;
  const main = ranked.slice(0, split);
  const rare = ranked.slice(split);
  const row = (item: RankedResort, index: number) => (
    <RankedResortRow
      key={item.resort.id}
      item={item}
      rank={index + 1}
      weeksParam={weeksParam}
      weeksText={weeksText}
      favorite={isFavorite(item.resort.id)}
      onToggleFavorite={() => onToggleFavorite(item.resort.id)}
    />
  );
  return (
    <div className="ranked">
      {/* Kolumnrubriker på desktop. Dolda för skärmläsare, varje rad har egna etiketter. */}
      <div className="ranked-head" aria-hidden="true">
        <span className="ranked-head__safety">Puder</span>
        <span className="ranked-head__snow">Nysnö {weeksText}</span>
      </div>
      <ol className="ranked-list" aria-labelledby={labelId}>
        {main.map((item, i) => row(item, i))}
      </ol>
      {rare.length > 0 ? (
        <details className="ranked-rare">
          <summary className="ranked-rare__summary">
            <span className="ranked-rare__show">
              Visa {rareText(rare.length, range)}
            </span>
            <span className="ranked-rare__hide">
              Dölj {rareText(rare.length, range)}
            </span>
          </summary>
          <ol
            className="ranked-list"
            start={split + 1}
            aria-label={`Orter där ${weeksText} nästan aldrig gett puder`}
          >
            {rare.map((item, i) => row(item, split + i))}
          </ol>
        </details>
      ) : null}
    </div>
  );
}
