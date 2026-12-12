import { useState } from "react";
import { loadsWithCors, photoSrcSet, photoUrl } from "../../lib/images";
import styles from "./FoodImage.module.css";

interface FoodImageProps {
  src?: string;
  alt: string;
  className?: string;
  loading?: "lazy" | "eager";
  /** How wide the image shows, as for <img sizes>: the browser picks the smallest file that's sharp enough. */
  sizes: string;
  /** Widths (CSS px) to offer; the largest is also the fallback src. */
  widths?: readonly number[];
  fetchPriority?: "high" | "low" | "auto";
}

const DEFAULT_WIDTHS = [160, 320, 480, 640] as const;

/** A food photo, right-sized for its slot, or a neutral placeholder when there's no photo or it fails to load. */
export default function FoodImage({ src, alt, className, loading, sizes, widths = DEFAULT_WIDTHS, fetchPriority }: FoodImageProps) {
  const [failedSrc, setFailedSrc] = useState<string>();
  if (!src || src === failedSrc) {
    // alt="" marks a decorative image, as on <img>: hide the placeholder from assistive tech too.
    const a11y = alt ? { role: "img", "aria-label": alt } : { "aria-hidden": true };
    return (
      <div className={className} {...a11y}>
        <div className={styles.placeholder}>
          <span aria-hidden="true">🍽️</span>
        </div>
      </div>
    );
  }
  const srcSet = photoSrcSet(src, widths);
  return (
    <img
      src={photoUrl(src, Math.max(...widths))}
      srcSet={srcSet}
      sizes={srcSet ? sizes : undefined}
      alt={alt}
      className={className}
      loading={loading}
      decoding="async"
      crossOrigin={loadsWithCors(src) ? "anonymous" : undefined}
      fetchPriority={fetchPriority}
      onError={() => setFailedSrc(src)}
    />
  );
}
