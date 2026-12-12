import StarIcon from "../../../../components/icons/StarIcon";
import PriceTag from "../../../../components/ui/PriceTag";
import { cx } from "../../../../lib/cx";
import { HERO_IMAGE } from "./heroImage";
import styles from "./HeroVisual.module.css";

/** Featured dish card with floating badges; slides in when `visible`. */
export default function HeroVisual({ visible }: { visible: boolean }) {
  return (
    <div className={cx(styles.visual, visible && styles.visible)}>
      <div className={styles.card}>
        <img
          src={HERO_IMAGE.src}
          srcSet={HERO_IMAGE.srcSet}
          sizes={HERO_IMAGE.sizes}
          fetchPriority="high"
          decoding="async"
          alt="Featured dish"
          className={styles.cardImg}
        />
        <div className={styles.label}>
          <span className={styles.emoji}>🥗</span>
          <div>
            <p className={styles.name}>Poke Bowl</p>
            <p className={styles.rest}>Bowl Theory</p>
          </div>
          <PriceTag className={styles.price}>₹380</PriceTag>
        </div>
      </div>
      {/* Floating badges */}
      <div className={cx(styles.badge, styles.badgeTime)}>
        <span>⚡</span>
        <span>22 min</span>
      </div>
      <div className={cx(styles.badge, styles.badgeRating)}>
        <StarIcon />
        <span>4.9 Rating</span>
      </div>
      <div className={cx(styles.badge, styles.badgeDeal)}>
        <span>🎉</span>
        <span>50% OFF</span>
      </div>
    </div>
  );
}
