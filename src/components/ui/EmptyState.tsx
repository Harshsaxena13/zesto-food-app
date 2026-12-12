import type { ReactNode } from "react";
import styles from "./StatusBox.module.css";

interface EmptyStateProps {
  title: string;
  message?: string;
  icon?: string;
  /** E.g. a button that clears the filters. */
  action?: ReactNode;
}

/** Shown when a list loaded fine but has nothing in it. */
export default function EmptyState({ title, message, icon = "🍽️", action }: EmptyStateProps) {
  return (
    <div className={styles.box}>
      <span className={styles.icon} aria-hidden="true">
        {icon}
      </span>
      <p className={styles.title}>{title}</p>
      {message && <p className={styles.message}>{message}</p>}
      {action && <div className={styles.action}>{action}</div>}
    </div>
  );
}
