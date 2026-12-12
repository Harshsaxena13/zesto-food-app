// Food photos come from Unsplash, which resizes on request and, with auto=format, sends AVIF or
// WebP to browsers that accept them. It also allows CORS, so the service worker can cache its
// photos as ordinary responses. Other image URLs are used as they are.
// (No DOM here: vite.config.ts imports this too.)

const RESIZABLE_HOST = "images.unsplash.com";

const resizable = (src: string) => {
  try {
    return new URL(src).hostname === RESIZABLE_HOST;
  } catch {
    return false;
  }
};

/** `src` at `width` CSS pixels wide, in the best format the browser takes. */
export function photoUrl(src: string, width: number, quality = 60): string {
  if (!resizable(src)) return src;
  const url = new URL(src);
  url.searchParams.set("w", String(width));
  url.searchParams.set("q", String(quality));
  url.searchParams.set("auto", "format");
  url.searchParams.set("fit", "crop");
  return url.toString();
}

/** A srcset offering `src` at each width, or undefined when the host can't resize. */
export function photoSrcSet(src: string, widths: readonly number[]): string | undefined {
  return resizable(src) ? widths.map((w) => `${photoUrl(src, w)} ${w}w`).join(", ") : undefined;
}

/**
 * Whether to load `src` with crossorigin="anonymous". The service worker can only store an opaque
 * copy of a no-cors image, and browsers count each opaque copy as megabytes of storage. Only for
 * hosts known to allow CORS: on any other host the image would fail to load.
 */
export const loadsWithCors = resizable;
