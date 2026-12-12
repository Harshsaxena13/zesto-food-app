import { cx } from "../../lib/cx";
import styles from "./VegMark.module.css";

/** India's food mark: a green square with a dot for vegetarian, red for non-vegetarian. */
export default function VegMark({ isVeg, className }: { isVeg: boolean; className?: string }) {
  return (
    <span
      className={cx(styles.mark, !isVeg && styles.nonVeg, className)}
      role="img"
      aria-label={isVeg ? "Veg" : "Non-veg"}
    />
  );
}
