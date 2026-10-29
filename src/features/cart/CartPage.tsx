import { Link } from "react-router";
import SimplePage from "../../components/SimplePage";
import Button from "../../components/ui/Button";
import PriceTag from "../../components/ui/PriceTag";
import { removeFromCart, useCartItems } from "./cartStore";
import styles from "./CartPage.module.css";

export default function CartPage() {
  const items = useCartItems();

  return (
    <SimplePage
      eyebrow="Cart"
      title="Your cart"
      description={
        items.length
          ? `${items.length} item${items.length === 1 ? "" : "s"} ready to order.`
          : "Your cart is empty. Add something tasty from the home page."
      }
    >
      {items.length > 0 && (
        <>
          <ul className={styles.list}>
            {items.map((item) => (
              <li key={item.id} className={styles.item}>
                <div className={styles.info}>
                  <p className={styles.name}>{item.name}</p>
                  <p className={styles.restaurant}>{item.restaurant}</p>
                </div>
                <PriceTag>{item.price}</PriceTag>
                <Button variant="ghost" size="sm" onClick={() => removeFromCart(item.id)}>
                  Remove
                </Button>
              </li>
            ))}
          </ul>
          <Link to="/checkout" className={styles.checkout}>
            Go to checkout →
          </Link>
        </>
      )}
    </SimplePage>
  );
}
