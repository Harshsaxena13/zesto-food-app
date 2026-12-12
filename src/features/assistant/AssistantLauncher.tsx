import { Suspense, lazy, useEffect, useRef } from "react";
import { cx } from "../../lib/cx";
import { closeAssistant, loadPanel, toggleAssistant, useAssistantUi } from "./assistantUi";
import styles from "./AssistantLauncher.module.css";

const AssistantPanel = lazy(loadPanel);
const prefetch = () => void loadPanel();

/**
 * The floating Zesto AI button (bottom-right, above the phone cart bar) and, once opened, the
 * panel. Mounted by the layout, outside the routes, so the conversation stays put across pages.
 */
export default function AssistantLauncher() {
  const { open, started, unread } = useAssistantUi();
  const button = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(open);

  // Closing hands focus back to the button (unless the user had moved on elsewhere).
  useEffect(() => {
    if (wasOpen.current && !open) {
      const panel = document.getElementById("zesto-ai-panel");
      if (!document.activeElement || document.activeElement === document.body || panel?.contains(document.activeElement)) {
        button.current?.focus();
      }
    }
    wasOpen.current = open;
  }, [open]);

  return (
    <>
      <button
        ref={button}
        type="button"
        className={cx(styles.fab, open && styles.open)}
        aria-label={open ? "Close Zesto AI" : unread ? "Chat with Zesto AI (new reply)" : "Chat with Zesto AI"}
        aria-expanded={open}
        aria-controls={started ? "zesto-ai-panel" : undefined}
        onClick={toggleAssistant}
        onPointerEnter={prefetch}
        onPointerDown={prefetch}
        onFocus={prefetch}
      >
        {open ? <CloseIcon /> : <SparkIcon />}
        {unread && !open && <span className={styles.dot} aria-hidden="true" />}
      </button>
      {started && (
        <Suspense fallback={open ? <div className={styles.loading} role="status" aria-label="Opening Zesto AI" /> : null}>
          <AssistantPanel onClose={closeAssistant} />
        </Suspense>
      )}
    </>
  );
}

function SparkIcon() {
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8L12 3z" fill="currentColor" />
      <path d="M18.5 14l.9 2.1 2.1.9-2.1.9-.9 2.1-.9-2.1-2.1-.9 2.1-.9.9-2.1z" fill="currentColor" opacity=".85" />
      <path d="M5.5 15.5l.6 1.4 1.4.6-1.4.6-.6 1.4-.6-1.4-1.4-.6 1.4-.6.6-1.4z" fill="currentColor" opacity=".7" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  );
}
