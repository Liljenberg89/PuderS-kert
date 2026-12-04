/**
 * Startsidans foto: Hendrik Morkel, Tokachi, Hokkaido (Unsplash License). Självhostat i public/images.
 * Delas av <picture> i HomeHero och förladdningen i routens links(), så att de alltid pekar på samma filer.
 */
const base = "/images/puder-tokachi";

export const HERO_IMAGE = {
  width: 2400,
  height: 1600,
  /*
   * Under 48rem visas fotot inzoomat (se --hero-zoom-mobile i HomeHero.css), så bilden ritas
   * ungefär 2,8 gånger skärmbredden.
   */
  sizes: "(max-width: 47.99rem) 280vw, 100vw",
  avif: `${base}-1200.avif 1200w, ${base}-2400.avif 2400w`,
  webp: `${base}-1200.webp 1200w, ${base}-2400.webp 2400w`,
  jpeg: `${base}-1200.jpg 1200w, ${base}-2400.jpg 2400w`,
  fallback: `${base}-1200.jpg`,
} as const;
