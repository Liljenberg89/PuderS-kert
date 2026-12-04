import type { RankedResort, WeekRange } from "@pudersakert/core";
import { chanceOf } from "../../../lib/chance";
import { formatList, formatWeeks } from "../../../lib/format";
import "./RankingAnswer.css";

interface RankingAnswerProps {
  ranked: readonly RankedResort[];
  range: WeekRange;
}

/** Så många orter på bästa nivån som nämns vid namn. */
const MAX_NAMES = 3;

/**
 * Svaret i en mening överst i rankingen: orterna på den bästa nivån som förekommer, högst tre
 * vid namn. Uppdateras när filtret ändras, så den läses upp (aria-live).
 */
export function RankingAnswer({ ranked, range }: RankingAnswerProps) {
  const weeks = formatWeeks(range);
  const top = ranked[0];
  const level = top ? chanceOf(top.safety) : null;
  if (!level || level.id === "nastan-aldrig") {
    return (
      <p className="ranking-answer" aria-live="polite">
        {weeks} har sällan gett puder på någon av orterna.
      </p>
    );
  }
  const names = ranked
    .filter((r) => chanceOf(r.safety)?.id === level.id)
    .map((r) => r.resort.name);
  const rest = names.length - MAX_NAMES;
  const shown =
    rest > 0 ? [...names.slice(0, MAX_NAMES), `${rest} till`] : names;
  return (
    <p className="ranking-answer" aria-live="polite">
      <span className="ranking-answer__lead">Bäst chans {weeks}:</span>{" "}
      <strong>{formatList(shown)}</strong>{" "}
      <span className="ranking-answer__level" data-chance={level.id}>
        <span className="chance-swatch" aria-hidden="true" />
        {level.label}
      </span>
    </p>
  );
}
