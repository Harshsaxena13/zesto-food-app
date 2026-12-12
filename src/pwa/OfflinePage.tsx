import { Link } from "react-router";
import Button from "../components/ui/Button";
import styles from "./Pwa.module.css";

/** Shown in place of pages that can't work without a connection (checkout, orders, your account). */
export default function OfflinePage() {
  return (
    <section className={styles.offline} aria-labelledby="offline-title">
      <title>You're offline · Zesto</title>
      <span className={styles.offlineIcon} aria-hidden="true">
        📡
      </span>
      <h1 id="offline-title" className={styles.offlineTitle}>
        You're offline
      </h1>
      <p className={styles.offlineText}>
        This page needs an internet connection. Restaurants and menus you've opened recently are saved on this device, and your cart is safe.
      </p>
      <div className={styles.offlineActions}>
        <Button onClick={() => window.location.reload()}>Try again</Button>
        <Link to="/" className={styles.offlineLink}>
          Browse saved restaurants
        </Link>
      </div>
    </section>
  );
}
