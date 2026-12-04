import type { Config } from "@react-router/dev/config";
import { SITE_PATHS } from "./app/lib/seo";

// Statisk sajt utan runtime-server (ADR 0001). Alla sidor förrenderas vid bygget,
// liksom 404-sidan och sitemap.xml.
export default {
  ssr: false,
  prerender: [...SITE_PATHS, "/404", "/sitemap.xml"],
} satisfies Config;
