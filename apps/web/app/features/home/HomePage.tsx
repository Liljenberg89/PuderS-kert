import {
  getResort,
  POWDER_THRESHOLD_CM,
  rankResorts,
  type HomeQuery,
  type IsoDate,
  type ResortWeeklyFile,
} from "@pudersakert/core";
import { useState } from "react";
import { ResortDirectory } from "../../components/ResortDirectory";
import { COUNTRY_NAMES } from "../../lib/countries";
import { useFavorites } from "../../lib/favorites";
import { formatWeeks } from "../../lib/format";
import { useHydrated } from "../../lib/useHydrated";
import { EmptyState } from "./components/EmptyState";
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
  const favorites = useFavorites();
  // Fokus flyttas till tomt läge bara när användaren själv bockat i favoritfiltret.
  const [userChoseFavorites, setUserChoseFavorites] = useState(false);
  const change = (next: Partial<HomeQuery>) => {
    setUserChoseFavorites(next.favoritesOnly === true);
    update(next);
  };

  const items = [...files.values()].flatMap((data) => {
    const resort = getResort(data.resortId);
    if (!resort) return [];
    if (query.country !== null && resort.country !== query.country) return [];
    if (query.favoritesOnly && !favorites.isFavorite(resort.id)) return [];
    return [{ resort, data }];
  });
  const ranked = rankResorts(items, query.range, query.seasons);

  return (
    <>
      <HomeFilters query={query} onChange={change} />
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
          isFavorite={favorites.isFavorite}
          onToggleFavorite={favorites.toggle}
        />
      ) : query.favoritesOnly && favorites.ids.length === 0 ? (
        <EmptyState
          text="Du har inga favoriter än. Tryck på stjärnan vid en ort för att spara den."
          actionLabel="Visa alla orter"
          onAction={() => change({ favoritesOnly: false })}
          focusOnMount={userChoseFavorites}
        />
      ) : query.favoritesOnly && query.country !== null ? (
        <EmptyState
          text={`Ingen av dina favoriter ligger i ${COUNTRY_NAMES[query.country]}.`}
          actionLabel="Visa alla länder"
          onAction={() => change({ country: null })}
          focusOnMount={userChoseFavorites}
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
