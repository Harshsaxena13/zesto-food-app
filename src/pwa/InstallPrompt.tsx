import { useState } from "react";
import Button from "../components/ui/Button";
import { toast } from "../components/toast/toastStore";
import { isIosSafari, isStandalone, promptInstall, useInstallState } from "./install";
import styles from "./Pwa.module.css";

const SNOOZE_KEY = "zesto:install-snoozed-until";
const SNOOZE_MS = 7 * 24 * 60 * 60_000;

// "Not now" hides the card for a week. Storage may be unavailable (private mode): then for this visit only.
const snoozed = () => {
  try {
    return Number(localStorage.getItem(SNOOZE_KEY) ?? 0) > Date.now();
  } catch {
    return false;
  }
};
const snooze = () => {
  try {
    localStorage.setItem(SNOOZE_KEY, String(Date.now() + SNOOZE_MS));
  } catch {
    // remembered for this visit only
  }
};

/**
 * "Install Zesto": shown when the browser offers installation (Chrome, Edge, Samsung Internet), or
 * with Add to Home Screen steps on iPhone Safari. Fixed in a corner, so it never shifts the page.
 */
export default function InstallPrompt() {
  const state = useInstallState();
  const [hidden, setHidden] = useState(snoozed);
  const ios = state === "none" && isIosSafari();

  if (hidden || isStandalone() || (state !== "ready" && !ios)) return null;

  const dismiss = () => {
    snooze();
    setHidden(true);
  };
  const install = async () => {
    const outcome = await promptInstall();
    if (outcome === "accepted") toast.success("Zesto is installed. Find it on your home screen.");
    else dismiss();
  };

  return (
    <aside className={styles.install} aria-labelledby="install-title" data-install-card="">
      <img src="/icons/pwa-192.png" alt="" width={44} height={44} className={styles.icon} />
      <div className={styles.text}>
        <p id="install-title" className={styles.title}>
          Install Zesto
        </p>
        <p className={styles.body}>
          {ios ? (
            <>
              Tap <strong>Share</strong>, then <strong>Add to Home Screen</strong>.
            </>
          ) : (
            "Order in a couple of taps from your home screen. It works offline, too."
          )}
        </p>
      </div>
      <div className={styles.actions}>
        {!ios && (
          <Button size="sm" onClick={() => void install()}>
            Install
          </Button>
        )}
        <button type="button" className={styles.later} onClick={dismiss}>
          Not now
        </button>
      </div>
    </aside>
  );
}
