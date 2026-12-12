import type { Order } from "@zesto/shared";
import { useNow } from "../../lib/hooks/useNow";
import { formatTime } from "./orderFormat";
import styles from "./OrderDetailPage.module.css";

const pad = (n: number) => String(n).padStart(2, "0");

/** 1:05:09 or 12:34 */
function clock(ms: number) {
  const total = Math.ceil(ms / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}

/** Ticks down to the order's estimated arrival; once delivered, says when. */
export default function EtaCountdown({ order }: { order: Order }) {
  const now = useNow(1000);

  if (order.status === "delivered") {
    const at = order.statusHistory.find((h) => h.status === "delivered")?.at;
    return (
      <div className={styles.eta}>
        <span className={styles.etaLabel}>Delivered</span>
        <span className={styles.etaValue}>{at ? formatTime(at) : "✓"}</span>
      </div>
    );
  }
  if (order.status === "cancelled" || !order.estimatedDeliveryAt) return null;

  const left = Date.parse(order.estimatedDeliveryAt) - now;
  const minutes = Math.ceil(left / 60_000);
  return (
    <div className={styles.eta}>
      <span className={styles.etaLabel}>{left > 0 ? "Arriving in" : "Arriving"}</span>
      {/* role="timer" isn't announced on every tick; the label gives the gist. */}
      <span className={styles.etaValue} role="timer" aria-label={left > 0 ? `About ${minutes} minute${minutes === 1 ? "" : "s"}` : "Any minute now"}>
        {left > 0 ? clock(left) : "Any minute now"}
      </span>
      <span className={styles.etaBy}>by {formatTime(order.estimatedDeliveryAt)}</span>
    </div>
  );
}
