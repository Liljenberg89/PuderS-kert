import {
  getResort,
  POWDER_THRESHOLD_CM,
  rankResorts,
  type HomeQuery,
  type IsoDate,
  type ResortWeeklyFile,
  type SeasonStartYear,
} from "@pudersakert/core";
import { useState } from "react";
import { ResortDirectory } from "../../components/ResortDirectory";
import { COUNTRY_NAMES } from "../../lib/countries";
import { useFavorites } from "../../lib/favorites";
import { formatWeeks, formatWeeksWithDates } from "../../lib/format";
import { useHydrated } from "../../lib/useHydrated";
import { EmptyState } from "./components/EmptyState";
import {
  HomeHero,
  RANKING_HEADING_ID,
  RANKING_SECTION_ID,
} from "./components/HomeHero";
import { HomeFilters } from "./components/HomeFilters";
import { RankedResortList } from "./components/RankedResortList";
import { RankingSkeleton } from "./components/RankingSkeleton";
import { RankingAnswer } from "./components/RankingAnswer";
import { RankingKey } from "./components/RankingKey";
import { useHomeQuery } from "./useHomeQuery";
import "./HomePage.css";

interface HomePageProps {
  files: ReadonlyMap<string, ResortWeeklyFile>;
  today: IsoDate;
  /** Säsongen som veckornas datum räknas för (se calendarSeason). */
  season: SeasonStartYear;
}

function Ranking({ files, today, season }: HomePageProps) {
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
      {/* tabIndex -1: länken i ingressen lägger fokus här, så att nästa Tab går in i filtren. */}
      <h2 id={RANKING_HEADING_ID} tabIndex={-1} className="ranking-heading">
        Säkrast puder {formatWeeksWithDates(season, query.range)}
      </h2>
      {ranked.length > 0 ? (
        <RankingAnswer ranked={ranked} range={query.range} />
      ) : null}
      <p className="lead ranking-lead">
        Chansen bygger på hur många av de senaste {query.seasons} vintrarna som
        gav minst en puderdag under {formatWeeks(query.range)}, alltså ett dygn
        med minst {POWDER_THRESHOLD_CM} cm nysnö.
      </p>
      <HomeFilters query={query} season={season} onChange={change} />
      {ranked.length > 0 ? <RankingKey /> : null}
      {ranked.length > 0 ? (
        <RankedResortList
          ranked={ranked}
          range={query.range}
          labelId={RANKING_HEADING_ID}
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

export function HomePage({ files, today, season }: HomePageProps) {
  const hydrated = useHydrated();
  return (
    <>
      <HomeHero />
      <div className="page">
        <section id={RANKING_SECTION_ID} className="ranking">
          {hydrated ? (
            <Ranking files={files} today={today} season={season} />
          ) : (
            <RankingSkeleton />
          )}
        </section>
        <ResortDirectory headingLevel={2} />
      </div>
    </>
  );
}
