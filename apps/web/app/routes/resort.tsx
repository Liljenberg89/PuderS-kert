import { getResort } from "@pudersakert/core";
import { useParams } from "react-router";
import { ResortPage } from "../features/resort/ResortPage";
import { dataset } from "../lib/dataset";
import NotFound from "./not-found";

export function meta({ params }: { params: { id?: string } }) {
  const resort = params.id ? getResort(params.id) : undefined;
  if (!resort) return [{ title: "Sidan finns inte – PuderSäkert" }];
  return [
    { title: `${resort.name}: vilka veckor ger oftast puder? – PuderSäkert` },
    {
      name: "description",
      content: `Pudersäkerhet vecka för vecka i ${resort.name} (${resort.region}), baserat på 20 års väderdata.`,
    },
  ];
}

export default function ResortRoute() {
  const { id } = useParams();
  const resort = id ? getResort(id) : undefined;
  if (!resort) return <NotFound />;
  return <ResortPage key={resort.id} resort={resort} files={dataset.files} />;
}
