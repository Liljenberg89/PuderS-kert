import { resorts, type Resort } from "@pudersakert/core";

export const SITE_URL = "https://pudersakert.se";
export const SITE_NAME = "PuderSäkert";

/** Alla indexerbara sidor. Används av prerender och sitemap. */
export const SITE_PATHS: readonly string[] = [
  "/",
  "/om",
  ...resorts.map((r) => `/skidort/${r.id}`),
];

interface PageMetaInput {
  title: string;
  description: string;
  path: string;
}

/** Titel, beskrivning, kanonisk länk och Open Graph för en sida. */
export function pageMeta({ title, description, path }: PageMetaInput) {
  const url = `${SITE_URL}${path}`;
  return [
    { title },
    { name: "description", content: description },
    { tagName: "link", rel: "canonical", href: url },
    { property: "og:type", content: "website" },
    { property: "og:site_name", content: SITE_NAME },
    { property: "og:locale", content: "sv_SE" },
    { property: "og:title", content: title },
    { property: "og:description", content: description },
    { property: "og:url", content: url },
    { property: "og:image", content: `${SITE_URL}/og.png` },
    { property: "og:image:width", content: "1200" },
    { property: "og:image:height", content: "630" },
    { name: "twitter:card", content: "summary_large_image" },
  ];
}

/** schema.org SkiResort för ortsidan. */
export function resortJsonLd(resort: Resort) {
  return {
    "@context": "https://schema.org",
    "@type": "SkiResort",
    name: resort.name,
    url: `${SITE_URL}/skidort/${resort.id}`,
    address: {
      "@type": "PostalAddress",
      addressCountry: resort.country,
      addressRegion: resort.region,
    },
    geo: {
      "@type": "GeoCoordinates",
      latitude: resort.lat,
      longitude: resort.lon,
      elevation: resort.topElevation,
    },
  };
}

export function sitemapXml(paths: readonly string[]): string {
  const urls = paths
    .map((path) => `  <url><loc>${SITE_URL}${path}</loc></url>`)
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}
