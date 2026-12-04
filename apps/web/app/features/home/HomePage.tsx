import {
  getResort,
  POWDER_THRESHOLD_CM,
  rankResorts,
  type IsoDate,
  type Resort,
  type ResortWeeklyFile,
} from "@pudersakert/core";
import { ResortDirectory } from "../../components/ResortDirectory";
import { formatWeeks } from "../../lib/format";
import { useHydrated } from "../../lib/useHydrated";
import { HomeFilters } from "./components/HomeFilters";
import { RankedResortList } from "./components/RankedResortList";
import { RankingSkeleton } from "./components/RankingSkeleton";
import { useHomeQuery } from "./useHomeQuery";

interface HomePageProps {
  files: ReadonlyMap<string, ResortWeeklyFile>;
  today: IsoDate;
}

function Ranking({ files, today }: HomePageProps) {
  const [query, update] = useHomeQuery(today);
  const items = [...files.values()].flatMap((data) => {
    const resort: Resort | undefined = getResort(data.resortId);
    return resort &&
      (query.country === null || resort.country === query.country)
      ? [{ resort, data }]
      : [];
  });
  const ranked = rankResorts(items, query.range, query.seasons);
  return (
    <>
      <HomeFilters query={query} onChange={update} />
      <h2 id="ranking-rubrik">Säkrast puder {formatWeeks(query.range)}</h2>
      <p className="lead">
        Andel av de senaste {query.seasons} säsongerna med minst en puderdag (≥{" "}
        {POWDER_THRESHOLD_CM} cm på ett dygn).
      </p>
      {ranked.length > 0 ? (
        <RankedResortList
          ranked={ranked}
          range={query.range}
          labelId="ranking-rubrik"
        />
      ) : (
        <p>Ingen data finns för det här urvalet än.</p>
      )}
    </>
  );
}

export function HomePage({ files, today }: HomePageProps) {
  const hydrated = useHydrated();
  return (
    <div className="page">
      <h1 className="visually-hidden">Vilken vecka ger oftast puder?</h1>
      {hydrated ? <Ranking files={files} today={today} /> : <RankingSkeleton />}
      <ResortDirectory headingLevel={2} />
    </div>
  );
}
