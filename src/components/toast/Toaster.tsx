import { cx } from "../../lib/cx";
import { dismissToast, useToasts } from "./toastStore";
import styles from "./Toaster.module.css";

/** Renders toasts. Mounted once, at the app root. */
export default function Toaster() {
  const toasts = useToasts();

  return (
    // Always present, so screen readers are already watching it when a toast appears.
    <div className={styles.stack} aria-live="polite">
      {toasts.map(({ id, kind, message }) => (
        <div key={id} className={cx(styles.toast, styles[kind])} role={kind === "error" ? "alert" : "status"}>
          <span className={styles.icon} aria-hidden="true">
            {kind === "error" ? "!" : "✓"}
          </span>
          <p className={styles.message}>{message}</p>
          <button type="button" className={styles.close} onClick={() => dismissToast(id)} aria-label="Dismiss">
            ×
          </button>
        </div>
      ))}
    </div>
  );
}
