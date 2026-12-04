import { measurementElevation, type Resort } from "@pudersakert/core";
import { formatElevation } from "../../../lib/elevation";

interface ResortFactsProps {
  resort: Resort;
}

export function ResortFacts({ resort }: ResortFactsProps) {
  return (
    <>
      <dl className="resort-facts">
        <div>
          <dt>Dalstation</dt>
          <dd>{formatElevation(resort.baseElevation)}</dd>
        </div>
        <div>
          <dt>Topp</dt>
          <dd>{formatElevation(resort.topElevation)}</dd>
        </div>
        <div>
          <dt>Mäthöjd</dt>
          <dd>{formatElevation(measurementElevation(resort))}</dd>
        </div>
      </dl>
      <p className="resort-facts__note">
        Data hämtas för mäthöjden, mitt emellan dal och topp.
      </p>
    </>
  );
}
