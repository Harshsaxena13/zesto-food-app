import { Link } from "react-router";
import ArrowRightIcon from "../../components/icons/ArrowRightIcon";
import { formatPrice } from "../../lib/format";
import { useCartCount, useCartStore, useCartSubtotal } from "../cart/cartStore";
import styles from "./MobileCartBar.module.css";

/** Pinned to the bottom of phone screens while the cart has something in it. */
export default function MobileCartBar() {
  const count = useCartCount();
  const subtotal = useCartSubtotal();
  const restaurant = useCartStore((s) => s.restaurant);
  if (count === 0 || !restaurant) return null;

  return (
    // The attribute lets toasts move up out of its way.
    <div className={styles.bar} data-mobile-cart-bar="">
      <p className={styles.summary}>
        <span className={styles.total}>
          {count} item{count === 1 ? "" : "s"} · {formatPrice(subtotal)}
        </span>
        <span className={styles.from}>from {restaurant.name}</span>
      </p>
      <Link to="/cart" className={styles.view}>
        View cart
        <ArrowRightIcon />
      </Link>
    </div>
  );
}
