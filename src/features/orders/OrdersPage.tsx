import { Link } from "react-router";
import Button from "../../components/ui/Button";
import ListState from "../../components/ui/ListState";
import Skeleton from "../../components/ui/Skeleton";
import { useOrders } from "./api";
import OrderCard from "./OrderCard";
import { useReorder } from "./useReorder";
import styles from "./OrdersPage.module.css";

export default function OrdersPage() {
  const query = useOrders();
  const { reorder, busyId } = useReorder();
  const orders = query.data?.pages.flatMap((page) => page.items);

  return (
    <section className={styles.page}>
      <title>Your orders · Zesto</title>
      <h1 className={styles.title}>Your orders</h1>
      <ListState
        query={query}
        items={orders}
        loadingLabel="Loading your orders"
        errorTitle="Couldn't load your orders"
        empty={{
          icon: "🧾",
          title: "No orders yet",
          message: "Once you order, you can track it and reorder from here.",
          action: (
            <Link to="/" className={styles.link}>
              Find something to eat →
            </Link>
          ),
        }}
        skeleton={
          <div className={styles.list}>
            {Array.from({ length: 3 }, (_, i) => (
              <Skeleton key={i} height={132} radius={20} />
            ))}
          </div>
        }
      >
        {(items) => (
          <>
            <ul className={styles.list}>
              {items.map((order) => (
                <li key={order.id}>
                  <OrderCard order={order} onReorder={() => void reorder(order)} reordering={busyId === order.id} />
                </li>
              ))}
            </ul>
            {query.hasNextPage && (
              <Button variant="ghost" className={styles.more} onClick={() => query.fetchNextPage()} disabled={query.isFetchingNextPage}>
                {query.isFetchingNextPage ? "Loading…" : "Show older orders"}
              </Button>
            )}
          </>
        )}
      </ListState>
    </section>
  );
}
