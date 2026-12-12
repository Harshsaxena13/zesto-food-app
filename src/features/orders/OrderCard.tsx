import type { Order } from "@zesto/shared";
import { Link } from "react-router";
import Button from "../../components/ui/Button";
import FoodImage from "../../components/ui/FoodImage";
import { cx } from "../../lib/cx";
import { formatPrice } from "../../lib/format";
import { isActive } from "./api";
import { STATUS_LABEL, formatDateTime } from "./orderFormat";
import styles from "./OrdersPage.module.css";

interface OrderCardProps {
  order: Order;
  onReorder: () => void;
  reordering: boolean;
}

/** One past or current order in the history list. */
export default function OrderCard({ order, onReorder, reordering }: OrderCardProps) {
  const active = isActive(order);
  const titleId = `order-${order.id}`;

  return (
    <article className={styles.card} aria-labelledby={titleId}>
      <FoodImage src={order.restaurant.image} alt="" className={styles.thumb} loading="lazy" sizes="96px" widths={[96, 192]} />
      <div className={styles.body}>
        <div className={styles.head}>
          <h2 id={titleId} className={styles.name}>
            {order.restaurant.name}
          </h2>
          <span className={cx(styles.status, active ? styles.statusActive : styles[order.status])}>{STATUS_LABEL[order.status]}</span>
        </div>
        <p className={styles.meta}>
          {formatDateTime(order.placedAt)} · {formatPrice(order.bill.total)}
        </p>
        <p className={styles.dishes}>{order.items.map((i) => `${i.qty} × ${i.name}`).join(", ")}</p>
        <div className={styles.actions}>
          <Link to={`/orders/${order.id}`} className={cx(styles.link, active && styles.linkActive)}>
            {active ? "Track order →" : "View details"}
          </Link>
          <Button variant="ghost" size="sm" onClick={onReorder} disabled={reordering} aria-label={`Reorder from ${order.restaurant.name}`}>
            {reordering ? "Adding…" : "Reorder"}
          </Button>
        </div>
      </div>
    </article>
  );
}
