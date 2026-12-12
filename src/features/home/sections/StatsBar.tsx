import type { Stats } from "@zesto/shared";
import { Fragment } from "react";
import { useStats } from "../../../api/stats";
import Button from "../../../components/ui/Button";
import Skeleton from "../../../components/ui/Skeleton";
import { cx } from "../../../lib/cx";
import { useInView } from "../../../lib/hooks/useInView";
import styles from "./StatsBar.module.css";

const count = new Intl.NumberFormat("en-IN", { notation: "compact", maximumFractionDigits: 1 });

/** The bar's items; a value is undefined while the stats load. */
function statItems(stats: Stats | undefined) {
  const show = <T,>(value: T | null | undefined, format: (v: T) => string) =>
    value === undefined ? undefined : value === null ? "—" : format(value);
  return [
    { label: "Restaurants", value: show(stats?.restaurants, count.format) },
    { label: "Avg Delivery", value: show(stats?.avgDeliveryMinutes, (m) => `${m} min`) },
    { label: "Dishes", value: show(stats?.dishes, count.format) },
    { label: "Cuisines", value: show(stats?.cuisines, count.format) },
    { label: "Avg Rating", value: show(stats?.avgRating, (r) => `${r.toFixed(1)}★`) },
    { label: "Support", value: "24/7" },
  ];
}

export default function StatsBar() {
  const [ref, inView] = useInView<HTMLElement>();
  const query = useStats();

  // Nothing to show off yet; the sections below explain the empty catalogue.
  if (query.data?.restaurants === 0) return null;

  const items = statItems(query.data);
  return (
    <section
      ref={ref}
      className={cx(styles.bar, inView && styles.visible)}
      aria-label="Zesto in numbers"
      aria-busy={query.isPending}
    >
      {query.isError ? (
        <div className={styles.error} role="alert">
          <span>Couldn't load Zesto's numbers.</span>
          <Button size="sm" onClick={() => query.refetch()} disabled={query.isFetching}>
            {query.isFetching ? "Retrying…" : "Try again"}
          </Button>
        </div>
      ) : (
        items.map(({ label, value }, i) => (
          <Fragment key={label}>
            <div className={styles.item} style={{ "--i": i }}>
              {value === undefined ? (
                <Skeleton width={56} height={24} radius={6} className={styles.valueSkeleton} />
              ) : (
                <span className={styles.value}>{value}</span>
              )}
              <span className={styles.label}>{label}</span>
            </div>
            {i < items.length - 1 && (
              <span className={styles.divider} aria-hidden="true">
                ·
              </span>
            )}
          </Fragment>
        ))
      )}
    </section>
  );
}
