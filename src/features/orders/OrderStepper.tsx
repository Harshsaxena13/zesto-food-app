import { ORDER_PROGRESS, type Order } from "@zesto/shared";
import { cx } from "../../lib/cx";
import { STATUS_LABEL, formatTime } from "./orderFormat";
import styles from "./OrderStepper.module.css";

type StepState = "done" | "current" | "todo";
const STATE_TEXT: Record<StepState, string> = { done: "done", current: "now", todo: "to come" };

/** Placed → Confirmed → Preparing → On the way → Delivered, with the time each happened. */
export default function OrderStepper({ order }: { order: Order }) {
  const reachedAt = new Map(order.statusHistory.map((h) => [h.status, h.at]));
  const current = ORDER_PROGRESS.indexOf(order.status as (typeof ORDER_PROGRESS)[number]);
  const finished = order.status === "delivered";

  return (
    <ol className={styles.steps} aria-label="Order progress">
      {ORDER_PROGRESS.map((step, i) => {
        const state: StepState = finished || i < current ? "done" : i === current ? "current" : "todo";
        const at = reachedAt.get(step);
        return (
          <li key={step} className={cx(styles.step, styles[state])} aria-current={state === "current" ? "step" : undefined}>
            <span className={styles.dot} aria-hidden="true">
              {state === "done" ? "✓" : i + 1}
            </span>
            <span className={styles.label}>
              {STATUS_LABEL[step]}
              <span className={styles.hidden}>, {STATE_TEXT[state]}</span>
            </span>
            {at && <span className={styles.time}>{formatTime(at)}</span>}
          </li>
        );
      })}
    </ol>
  );
}
