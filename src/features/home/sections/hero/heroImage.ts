// The hero's featured-dish photo: the home page's largest paint. It ships with the app (public/images/hero,
// WebP copies of an Unsplash photo) rather than coming from Unsplash, so it's on screen as soon as the
// page renders. vite.config.ts preloads exactly this from index.html, before any JavaScript runs.
const WIDTHS = [320, 480, 560, 720, 960];
const at = (width: number) => `/images/hero/poke-bowl-${width}.webp`;

export const HERO_IMAGE = {
  src: at(560),
  srcSet: WIDTHS.map((w) => `${at(w)} ${w}w`).join(", "),
  sizes: "(max-width: 640px) 70vw, 400px",
};
