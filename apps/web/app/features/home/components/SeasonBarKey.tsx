import type { SeasonCount } from "@pudersakert/core";
import { Link } from "react-router";
import { SeasonBar } from "../../../components/SeasonBar";
import { ABOUT_NUMBERS_PATH } from "../../../lib/format";
import "./SeasonBarKey.css";

interface SeasonBarKeyProps {
  seasons: SeasonCount;
}

/** Exempel med blandade vintrar, så att det syns att rutorna står i tidsordning. */
function exampleHistory(seasons: SeasonCount) {
  return Array.from({ length: seasons }, (_, i) => ({ powder: i % 3 !== 1 }));
}

/** Teckenförklaring under rankingens ingress: hur rutorna och snöfallet läses. */
export function SeasonBarKey({ seasons }: SeasonBarKeyProps) {
  const history = exampleHistory(seasons);
  const hits = history.filter((w) => w.powder).length;
  return (
    <div className="season-bar-key">
      <p className="season-bar-key__row">
        <span className="season-bar-key__bar">
          <SeasonBar
            safety={{ hits, seasons, ratio: hits / seasons }}
            history={history}
          />
        </span>
        <span>
          En ruta per vinter, äldst till vänster. <strong>Fylld ruta</strong>{" "}
          betyder minst en puderdag den veckan.
        </span>
      </p>
      <p>
        <strong>Nysnö ett normalt år</strong> är hur många cm snö som brukar
        falla under veckan: hälften av vintrarna fick mer, hälften mindre.{" "}
        <Link to={ABOUT_NUMBERS_PATH}>Så läser du siffrorna</Link>
      </p>
    </div>
  );
}
