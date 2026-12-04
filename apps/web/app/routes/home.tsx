import { HomePage } from "../features/home/HomePage";
import { HERO_IMAGE } from "../features/home/heroImage";
import { calendarSeason } from "../lib/chance";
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

/** Fotot i ingressen är sidans LCP-element. type gör att webbläsare utan AVIF hoppar över förladdningen. */
export function links() {
  return [
    {
      rel: "preload",
      as: "image",
      type: "image/avif",
      imageSrcSet: HERO_IMAGE.avif,
      imageSizes: HERO_IMAGE.sizes,
      fetchPriority: "high",
    },
  ];
}

export default function Home() {
  const today = todayIso();
  return (
    <HomePage
      files={dataset.files}
      today={today}
      season={calendarSeason(dataset.meta, today)}
    />
  );
}
