import { type Order, distanceKm } from "@zesto/shared";
import { Suspense, lazy } from "react";
import { Link, useParams } from "react-router";
import { ApiError } from "../../api/client";
import PageSkeleton from "../../app/PageSkeleton";
import SimplePage from "../../components/SimplePage";
import ErrorState from "../../components/ui/ErrorState";
import Skeleton from "../../components/ui/Skeleton";
import { formatPrice } from "../../lib/format";
import { useLiveStatus } from "../../realtime/socket";
import BillBreakdown from "../checkout/BillBreakdown";
import { describeSlot } from "../checkout/slotFormat";
import { isActive, useOrder } from "./api";
import EtaCountdown from "./EtaCountdown";
import HelpButton from "./HelpButton";
import OrderStepper from "./OrderStepper";
import { headline, orderRef } from "./orderFormat";
import { useOrderTracking } from "./useOrderTracking";
import styles from "./OrderDetailPage.module.css";

// Leaflet loads only when a tracking map is on screen.
const TrackingMap = lazy(() => import("./TrackingMap"));

export default function OrderDetailPage() {
  const { id = "" } = useParams();
  const query = useOrder(id);
  useOrderTracking(id, query.data ? isActive(query.data) : false);

  if (query.isPending) return <PageSkeleton />;
  if (query.isError) {
    const missing = query.error instanceof ApiError && [400, 404].includes(query.error.status);
    return missing ? (
      <SimplePage eyebrow="Order" title="We couldn't find that order" description="It may belong to another account." />
    ) : (
      <div className={styles.page}>
        <ErrorState title="Couldn't load this order" error={query.error} onRetry={() => query.refetch()} retrying={query.isFetching} />
      </div>
    );
  }
  return <OrderView order={query.data} />;
}

function LiveBadge() {
  const status = useLiveStatus();
  if (status === "offline") return null;
  return (
    <span className={status === "live" ? styles.live : styles.reconnecting} role="status">
      {status === "live" ? "● Live" : "Reconnecting…"}
    </span>
  );
}

function OrderView({ order }: { order: Order }) {
  const { title, detail } = headline(order);
  const active = isActive(order);
  const { address, payment, bill, rider, restaurant } = order;
  const riderKm = rider && address.location && active ? distanceKm(rider.location, address.location) : null;

  return (
    <section className={styles.page}>
      <title>{`${title} · Zesto`}</title>
      <div className={styles.top}>
        <div className={styles.heading}>
          <p className={styles.eyebrow}>
            Order {orderRef(order.id)} · {restaurant.name}
            {active && <LiveBadge />}
          </p>
          <h1 className={styles.title}>{title}</h1>
          <p className={styles.lead}>{detail}</p>
        </div>
        <EtaCountdown order={order} />
      </div>

      <div className={styles.card}>
        {order.status === "cancelled" ? (
          <p className={styles.cancelled}>This order was cancelled.</p>
        ) : (
          <OrderStepper order={order} />
        )}
      </div>

      <div className={styles.grid}>
        <div className={styles.main}>
          {restaurant.location && address.location && (
            <Suspense fallback={<Skeleton height={300} radius={24} />}>
              <TrackingMap
                restaurant={{ name: restaurant.name, location: restaurant.location }}
                home={address.location}
                rider={rider && order.status !== "delivered" ? { name: rider.name, location: rider.location } : null}
              />
            </Suspense>
          )}
          {riderKm !== null && rider && (
            <p className={styles.riderNote} aria-live="polite">
              🛵 {rider.name} is {riderKm < 0.1 ? "at your door" : `${riderKm.toFixed(1)} km away`}
            </p>
          )}

          <div className={styles.card}>
            <h2 className={styles.cardTitle}>Delivering to</h2>
            <p className={styles.text}>
              <strong>{address.label}</strong> · {[address.line1, address.line2, address.landmark, `${address.city} ${address.postalCode}`].filter(Boolean).join(", ")}
            </p>
            <p className={styles.text}>{describeSlot(order.slot)}</p>
          </div>
        </div>

        <aside className={styles.side}>
          <div className={styles.card}>
            <h2 className={styles.cardTitle}>
              <Link to={`/restaurant/${restaurant.slug}`}>{restaurant.name}</Link>
            </h2>
            <ul className={styles.items}>
              {order.items.map((item) => (
                <li key={item.menuItemId}>
                  <span>
                    <strong>{item.qty} ×</strong> {item.name}
                  </span>
                  <span>{formatPrice(item.price * item.qty)}</span>
                </li>
              ))}
            </ul>
            <BillBreakdown bill={bill} discountLabel={order.offer?.code ?? order.offer?.description} />
            <p className={styles.text}>
              {payment.provider === "cod"
                ? order.status === "delivered"
                  ? "Paid in cash on delivery."
                  : `Cash on delivery: please have ${formatPrice(bill.total)} ready for the rider.`
                : payment.status === "paid"
                  ? `Paid ${formatPrice(bill.total)} online.`
                  : `Online payment: ${payment.status}.`}
            </p>
          </div>
          <HelpButton order={order} />
          <Link to="/orders" className={styles.back}>
            ← All orders
          </Link>
        </aside>
      </div>
    </section>
  );
}
