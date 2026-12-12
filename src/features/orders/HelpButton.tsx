import type { Order } from "@zesto/shared";
import { useId, useRef } from "react";
import { Link } from "react-router";
import Button from "../../components/ui/Button";
import { orderRef } from "./orderFormat";
import styles from "./HelpButton.module.css";

const SUPPORT_EMAIL = "support@zesto.in";

/** "Need help?": ways to get in touch, with the order reference to quote. */
export default function HelpButton({ order }: { order: Order }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const ref = orderRef(order.id);
  const close = () => dialog.current?.close();
  const riderPhone = order.status === "out_for_delivery" ? order.rider?.phone : undefined;

  return (
    <>
      <Button variant="ghost" className={styles.trigger} onClick={() => dialog.current?.showModal()}>
        Need help with this order?
      </Button>
      <dialog
        ref={dialog}
        className={styles.dialog}
        aria-labelledby={titleId}
        onClick={(e) => e.target === e.currentTarget && close()} // a click on the backdrop
      >
        <div className={styles.content}>
          <h2 id={titleId} className={styles.title}>
            Help with this order
          </h2>
          <p className={styles.ref}>
            Order reference <strong>{ref}</strong>
          </p>
          <ul className={styles.options}>
            {riderPhone && (
              <li>
                <a className={styles.option} href={`tel:${riderPhone}`}>
                  <span aria-hidden="true">📞</span> Call {order.rider?.name}
                </a>
              </li>
            )}
            <li>
              <a className={styles.option} href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(`Help with order ${ref}`)}`}>
                <span aria-hidden="true">✉️</span> Email support
              </a>
            </li>
            <li>
              <Link className={styles.option} to="/help" onClick={close}>
                <span aria-hidden="true">📖</span> Visit the help centre
              </Link>
            </li>
          </ul>
          <Button onClick={close}>Close</Button>
        </div>
      </dialog>
    </>
  );
}
