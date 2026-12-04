import { getResort } from "@pudersakert/core";
import { useParams } from "react-router";
import { ResortPage } from "../features/resort/ResortPage";
import { calendarSeason } from "../lib/chance";
import { COUNTRY_NAMES } from "../lib/countries";
import { dataset } from "../lib/dataset";
import { pageMeta, resortJsonLd } from "../lib/seo";
import { todayIso } from "../lib/today";
import NotFound, { meta as notFoundMeta } from "./not-found";

export function meta({ params }: { params: { id?: string } }) {
  const resort = params.id ? getResort(params.id) : undefined;
  if (!resort) return notFoundMeta();
  return [
    ...pageMeta({
      title: `${resort.name}: vilka veckor ger oftast puder? – PuderSäkert`,
      description: `Pudersäkerhet vecka för vecka i ${resort.name} (${resort.region}, ${COUNTRY_NAMES[resort.country]}), baserat på 20 års väderdata.`,
      path: `/skidort/${resort.id}`,
    }),
    { "script:ld+json": resortJsonLd(resort) },
  ];
}

export default function ResortRoute() {
  const { id } = useParams();
  const resort = id ? getResort(id) : undefined;
  if (!resort) return <NotFound />;
  return (
    <ResortPage
      key={resort.id}
      resort={resort}
      files={dataset.files}
      season={calendarSeason(dataset.meta, todayIso())}
    />
  );
}
