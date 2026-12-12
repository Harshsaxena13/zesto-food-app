import Button from "./Button";
import styles from "./StatusBox.module.css";

interface ErrorStateProps {
  title: string;
  error: Error | null;
  onRetry: () => void;
  retrying?: boolean;
}

/** Shown when loading failed; the error's message explains why and Retry refetches. */
export default function ErrorState({ title, error, onRetry, retrying = false }: ErrorStateProps) {
  return (
    <div className={styles.box} role="alert">
      <span className={styles.icon} aria-hidden="true">
        ⚠️
      </span>
      <p className={styles.title}>{title}</p>
      {error?.message && <p className={styles.message}>{error.message}</p>}
      <Button variant="ghost" size="sm" className={styles.action} onClick={onRetry} disabled={retrying}>
        {retrying ? "Retrying…" : "Try again"}
      </Button>
    </div>
  );
}
