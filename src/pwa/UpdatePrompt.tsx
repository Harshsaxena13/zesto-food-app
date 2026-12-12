import { useRegisterSW } from "virtual:pwa-register/react";
import Button from "../components/ui/Button";
import styles from "./Pwa.module.css";

/**
 * Registers the service worker. When a new version has downloaded, asks before switching to it,
 * rather than reloading by itself and losing whatever the customer was doing.
 */
export default function UpdatePrompt() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW();

  if (!needRefresh) return null;
  return (
    <div className={styles.update} role="status">
      <span>A new version of Zesto is ready.</span>
      <span className={styles.updateActions}>
        <Button size="sm" onClick={() => void updateServiceWorker(true)}>
          Reload
        </Button>
        <button type="button" className={styles.later} onClick={() => setNeedRefresh(false)}>
          Later
        </button>
      </span>
    </div>
  );
}
