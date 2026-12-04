import "./RankingSkeleton.css";

/** Platshållare innan sidan är hydrerad och har läst URL:en och dagens datum. */
export function RankingSkeleton() {
  return (
    <div className="ranking-skeleton" aria-busy="true">
      <span className="visually-hidden">Rankingen laddas</span>
      <div className="ranking-skeleton__filters" aria-hidden="true" />
      {Array.from({ length: 8 }, (_, i) => (
        <div key={i} className="ranking-skeleton__row" aria-hidden="true" />
      ))}
    </div>
  );
}
