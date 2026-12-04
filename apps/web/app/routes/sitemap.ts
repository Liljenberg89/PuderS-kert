import { SITE_PATHS, sitemapXml } from "../lib/seo";

/** Resursrutt som förrenderas till build/client/sitemap.xml. */
export function loader() {
  return new Response(sitemapXml(SITE_PATHS), {
    headers: { "Content-Type": "application/xml; charset=utf-8" },
  });
}
