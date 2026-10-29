import Skeleton from "../components/ui/Skeleton";
import styles from "./PageSkeleton.module.css";

/** Suspense fallback while a lazy route's chunk loads. */
export default function PageSkeleton() {
  return (
    <div className={styles.page} role="status" aria-label="Loading page">
      <Skeleton width={110} height={12} />
      <Skeleton width="45%" height={36} radius={10} />
      <Skeleton width="65%" height={16} />
      <div className={styles.grid}>
        {Array.from({ length: 3 }, (_, i) => (
          <Skeleton key={i} height={220} radius={20} />
        ))}
      </div>
    </div>
  );
}
