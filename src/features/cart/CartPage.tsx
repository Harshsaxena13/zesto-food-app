import { Link } from "react-router";
import SimplePage from "../../components/SimplePage";
import Button from "../../components/ui/Button";
import PriceTag from "../../components/ui/PriceTag";
import VegMark from "../../components/ui/VegMark";
import { formatPrice } from "../../lib/format";
import { useCartCount, useCartStore, useCartSubtotal } from "./cartStore";
import QuantityControl from "./QuantityControl";
import styles from "./CartPage.module.css";

export default function CartPage() {
  const restaurant = useCartStore((s) => s.restaurant);
  const items = useCartStore((s) => s.items);
  const clear = useCartStore((s) => s.clear);
  const count = useCartCount();
  const subtotal = useCartSubtotal();

  if (!restaurant || items.length === 0) {
    return (
      <SimplePage
        eyebrow="Cart"
        title="Your cart is empty"
        description="Pick a restaurant and add something tasty. It'll wait for you here."
      />
    );
  }

  return (
    <SimplePage
      eyebrow="Cart"
      title="Your cart"
      description={`${count} item${count === 1 ? "" : "s"} from ${restaurant.name}.`}
    >
      <Link to={`/restaurant/${restaurant.slug}`} className={styles.more}>
        + Add more from {restaurant.name}
      </Link>
      <ul className={styles.list}>
        {items.map((line) => (
          <li key={line.menuItemId} className={styles.item}>
            <VegMark isVeg={line.isVeg} />
            <div className={styles.info}>
              <p className={styles.name}>{line.name}</p>
              <p className={line.isAvailable ? styles.each : styles.soldOut}>
                {line.isAvailable ? `${formatPrice(line.price)} each` : "Sold out: it won't be ordered"}
              </p>
            </div>
            <QuantityControl restaurant={restaurant} dish={line} />
            <PriceTag className={styles.lineTotal}>{formatPrice(line.price * line.qty)}</PriceTag>
          </li>
        ))}
      </ul>
      <div className={styles.summary}>
        <span>Subtotal</span>
        <strong>{formatPrice(subtotal)}</strong>
      </div>
      <div className={styles.actions}>
        <Button variant="ghost" size="sm" onClick={clear}>
          Clear cart
        </Button>
        <Link to="/checkout" className={styles.checkout}>
          Go to checkout →
        </Link>
      </div>
    </SimplePage>
  );
}
