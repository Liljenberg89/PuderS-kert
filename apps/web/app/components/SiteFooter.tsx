import type { DatasetMeta } from "@pudersakert/core";
import { Link } from "react-router";
import { ExternalLink } from "./ExternalLink";
import "./SiteFooter.css";

interface SiteFooterProps {
  meta: DatasetMeta | null;
}

const monthYear = new Intl.DateTimeFormat("sv-SE", {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

function DatasetLine({ meta }: { meta: DatasetMeta }) {
  const first = meta.seasons[0];
  const last = meta.seasons.at(-1);
  return (
    <p>
      {first && last ? `Säsonger ${first}–${last} · ` : null}
      Uppdaterad {monthYear.format(new Date(meta.generatedAt))} ·{" "}
      <Link to="/om">Om datan</Link>
    </p>
  );
}

export function SiteFooter({ meta }: SiteFooterProps) {
  return (
    <footer className="site-footer">
      <div className="site-footer__inner">
        <p>
          Väderdata:{" "}
          <ExternalLink href="https://open-meteo.com/">Open-Meteo</ExternalLink>{" "}
          (
          <ExternalLink href="https://creativecommons.org/licenses/by/4.0/">
            CC BY 4.0
          </ExternalLink>
          ), bearbetad: sammanställd per vecka och säsong.
        </p>
        {meta ? <DatasetLine meta={meta} /> : null}
        <p>PuderSäkert är ett ideellt hobbyprojekt.</p>
      </div>
    </footer>
  );
}
