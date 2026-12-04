import { HomePage } from "../features/home/HomePage";
import { dataset } from "../lib/dataset";
import { pageMeta } from "../lib/seo";
import { todayIso } from "../lib/today";

export function meta() {
  return pageMeta({
    title: "PuderSäkert – vilken vecka ger oftast puder?",
    description:
      "Se vilka veckor som oftast ger puder på 40 skidorter i Norden och Alperna, baserat på 20 års väderdata.",
    path: "/",
  });
}

export default function Home() {
  return <HomePage files={dataset.files} today={todayIso()} />;
}
