import { getResort } from "@pudersakert/core";
import { describe, expect, it } from "vitest";
import {
  pageMeta,
  resortJsonLd,
  SITE_PATHS,
  SITE_URL,
  sitemapXml,
} from "./seo";

describe("pageMeta", () => {
  it("ger titel, beskrivning, kanonisk länk och Open Graph", () => {
    const meta = pageMeta({
      title: "Åre – PuderSäkert",
      description: "Beskrivning",
      path: "/skidort/are",
    });
    expect(meta).toContainEqual({ title: "Åre – PuderSäkert" });
    expect(meta).toContainEqual({
      name: "description",
      content: "Beskrivning",
    });
    expect(meta).toContainEqual({
      tagName: "link",
      rel: "canonical",
      href: `${SITE_URL}/skidort/are`,
    });
    expect(meta).toContainEqual({
      property: "og:image",
      content: `${SITE_URL}/og.png`,
    });
    expect(meta).toContainEqual({ property: "og:locale", content: "sv_SE" });
  });
});

describe("resortJsonLd", () => {
  it("beskriver orten som SkiResort med plats och höjd", () => {
    const ld = resortJsonLd(getResort("st-anton")!);
    expect(ld).toMatchObject({
      "@context": "https://schema.org",
      "@type": "SkiResort",
      name: "St. Anton am Arlberg",
      url: `${SITE_URL}/skidort/st-anton`,
      address: {
        "@type": "PostalAddress",
        addressCountry: "AT",
        addressRegion: "Tyrolen",
      },
      geo: {
        "@type": "GeoCoordinates",
        latitude: 47.13,
        longitude: 10.26,
        elevation: 2811,
      },
    });
  });
});

describe("sitemap", () => {
  it("har startsidan, om-sidan och 40 ortsidor", () => {
    expect(SITE_PATHS).toHaveLength(42);
    const xml = sitemapXml(SITE_PATHS);
    expect(xml.match(/<loc>/g)).toHaveLength(42);
    expect(xml).toContain(`<loc>${SITE_URL}/</loc>`);
    expect(xml).toContain(`<loc>${SITE_URL}/skidort/are</loc>`);
    expect(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>')).toBe(true);
  });
});
