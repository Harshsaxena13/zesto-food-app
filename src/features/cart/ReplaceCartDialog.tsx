import { useEffect, useId, useRef } from "react";
import Button from "../../components/ui/Button";
import { useCartStore } from "./cartStore";
import styles from "./ReplaceCartDialog.module.css";

/**
 * "Replace cart?": shown when a dish is added from a restaurant other than the cart's. A native modal
 * <dialog> traps focus, closes on Escape and hands focus back to the Add button afterwards.
 */
export default function ReplaceCartDialog() {
  const pending = useCartStore((s) => s.pendingAdd);
  const current = useCartStore((s) => s.restaurant);
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const bodyId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (pending && !dialog?.open) dialog?.showModal();
    if (!pending && dialog?.open) dialog.close();
  }, [pending]);

  const keep = () => ref.current?.close(); // onClose clears pendingAdd
  const replace = () => {
    useCartStore.getState().confirmReplace();
    // Close now, before React re-renders, so the page is interactive again when the new stepper takes focus.
    ref.current?.close();
  };

  return (
    <dialog
      ref={ref}
      className={styles.dialog}
      aria-labelledby={titleId}
      aria-describedby={bodyId}
      onClose={() => useCartStore.getState().cancelReplace()}
      onClick={(e) => e.target === e.currentTarget && keep()} // a click on the backdrop
    >
      <div className={styles.content}>
        <span className={styles.icon} aria-hidden="true">
          🛒
        </span>
        <h2 id={titleId} className={styles.title}>
          Replace cart?
        </h2>
        <p id={bodyId} className={styles.body}>
          Your cart has dishes from <strong>{current?.name}</strong>. Start a new cart with{" "}
          <strong>{pending?.lines.length === 1 ? pending.lines[0]!.dish.name : `${pending?.lines.length} dishes`}</strong> from{" "}
          <strong>{pending?.restaurant.name}</strong> instead?
        </p>
        <div className={styles.actions}>
          <Button variant="ghost" onClick={keep}>
            Keep current cart
          </Button>
          <Button onClick={replace}>Start new cart</Button>
        </div>
      </div>
    </dialog>
  );
}
