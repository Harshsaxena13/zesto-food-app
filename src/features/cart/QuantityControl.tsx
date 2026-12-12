import { type CartRestaurant, MAX_ITEM_QTY } from "@zesto/shared";
import { useEffect, useRef } from "react";
import { cx } from "../../lib/cx";
import { type CartDish, addToCart, useCartStore, useLineQty } from "./cartStore";
import styles from "./QuantityControl.module.css";

interface QuantityControlProps {
  restaurant: CartRestaurant;
  dish: CartDish;
  /** E.g. the restaurant is closed. */
  disabled?: boolean;
  className?: string;
}

/** "Add" until the dish is in the cart, then a − qty + stepper. */
export default function QuantityControl({ restaurant, dish, disabled = false, className }: QuantityControlProps) {
  const qty = useLineQty(dish.menuItemId);
  const setQty = useCartStore((s) => s.setQty);
  const addRef = useRef<HTMLButtonElement>(null);
  const plusRef = useRef<HTMLButtonElement>(null);
  // The button pressed is swapped for another; keep keyboard focus on the matching control.
  const refocus = useRef<"add" | "plus" | null>(null);

  useEffect(() => {
    if (refocus.current === "plus") plusRef.current?.focus();
    if (refocus.current === "add") addRef.current?.focus();
    refocus.current = null;
  }, [qty]);

  if (qty === 0) {
    return (
      <button
        ref={addRef}
        type="button"
        className={cx(styles.add, className)}
        disabled={disabled}
        aria-label={`Add ${dish.name}`}
        onClick={() => {
          refocus.current = "plus"; // also right after "Replace cart?" → yes
          if (addToCart(restaurant, dish) === "full") refocus.current = null;
        }}
      >
        Add
      </button>
    );
  }

  return (
    <div className={cx(styles.stepper, className)} role="group" aria-label={`${dish.name} in cart`}>
      <button
        type="button"
        className={styles.step}
        aria-label={qty === 1 ? `Remove ${dish.name}` : `One less ${dish.name}`}
        onClick={() => {
          if (qty === 1) refocus.current = "add";
          setQty(dish.menuItemId, qty - 1);
        }}
      >
        −
      </button>
      <span className={styles.qty} aria-live="polite">
        {qty}
      </span>
      <button
        ref={plusRef}
        type="button"
        className={styles.step}
        aria-label={`One more ${dish.name}`}
        disabled={disabled || qty >= MAX_ITEM_QTY}
        onClick={() => setQty(dish.menuItemId, qty + 1)}
      >
        +
      </button>
    </div>
  );
}
