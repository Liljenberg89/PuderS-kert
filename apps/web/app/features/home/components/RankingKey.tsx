import { Link } from "react-router";
import { ChanceKey } from "../../../components/ChanceKey";
import { ABOUT_NUMBERS_PATH } from "../../../lib/format";
import { DRY_POWDER_LIMIT_TEXT } from "../../../lib/weather";
import "./RankingKey.css";

/** Kort teckenförklaring direkt ovanför listan: nivåerna, rutorna, nysnön och vädret, med länk till om-sidan. */
export function RankingKey() {
  return (
    <div className="ranking-key">
      <ChanceKey />
      <p>
        En ruta per vinter, fylld om den gav puder. Nysnö: cm som brukar falla
        ett normalt år. Temperaturen gäller mitt i backen, dygnet runt. Torrt
        puder: snön föll vid {DRY_POWDER_LIMIT_TEXT} eller kallare.{" "}
        <Link to={ABOUT_NUMBERS_PATH}>Så läser du siffrorna</Link>
      </p>
    </div>
  );
}
