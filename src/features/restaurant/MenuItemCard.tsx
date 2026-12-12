import type { Allergen, CartRestaurant, MenuItem } from "@zesto/shared";
import FoodImage from "../../components/ui/FoodImage";
import VegMark from "../../components/ui/VegMark";
import { cx } from "../../lib/cx";
import { ALLERGEN_LABEL } from "../../lib/diet";
import { formatPrice } from "../../lib/format";
import HeartButton from "../account/HeartButton";
import { toCartDish } from "../cart/cartStore";
import QuantityControl from "../cart/QuantityControl";
import styles from "./MenuItemCard.module.css";

interface MenuItemCardProps {
  item: MenuItem;
  restaurant: CartRestaurant;
  /** False while the restaurant is closed. */
  canOrder: boolean;
  /** The customer's allergens: dishes containing any are flagged. */
  avoid?: ReadonlySet<Allergen>;
}

export default function MenuItemCard({ item, restaurant, canOrder, avoid }: MenuItemCardProps) {
  const flagged = avoid ? item.allergens.filter((a) => avoid.has(a)) : [];
  const facts = [
    item.calories !== undefined && `${item.calories} kcal`,
    item.protein !== undefined && `${item.protein}g protein`,
  ].filter(Boolean);

  return (
    <article className={cx(styles.card, !item.isAvailable && styles.soldOut)}>
      <div className={styles.info}>
        <div className={styles.marks}>
          <VegMark isVeg={item.isVeg} />
          {item.spiceLevel > 0 && (
            <span className={styles.spice} role="img" aria-label={`Spice level ${item.spiceLevel} of 3`}>
              {"🌶️".repeat(item.spiceLevel)}
            </span>
          )}
        </div>
        <h3 className={styles.name}>{item.name}</h3>
        <p className={styles.price}>{formatPrice(item.price)}</p>
        {facts.length > 0 && <p className={styles.facts}>{facts.join(" · ")}</p>}
        {item.description && <p className={styles.description}>{item.description}</p>}
        {flagged.length > 0 && (
          <p className={styles.allergy}>
            <span aria-hidden="true">⚠️</span> Contains {flagged.map((a) => ALLERGEN_LABEL[a]).join(", ")}
          </p>
        )}
      </div>

      <div className={styles.media}>
        <FoodImage src={item.image} alt="" className={styles.image} loading="lazy" sizes="120px" widths={[120, 240, 360]} />
        <HeartButton kind="dishes" id={item.id} name={item.name} className={styles.heart} />
        <div className={styles.action}>
          {item.isAvailable ? (
            <QuantityControl restaurant={restaurant} dish={toCartDish(item)} disabled={!canOrder} />
          ) : (
            <span className={styles.soldOutLabel}>Sold out</span>
          )}
        </div>
      </div>
    </article>
  );
}
