import { useSyncExternalStore } from "react";

/** Chromium's install event: lets the page show its own install button instead of the browser's banner. */
interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

let deferred: BeforeInstallPromptEvent | null = null;
let installed = false;
const listeners = new Set<() => void>();
const changed = () => listeners.forEach((listener) => listener());

// Imported from main.tsx, so these are listening before the app renders: the event can come early.
window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault(); // no browser mini-banner: the app offers it (InstallPrompt)
  deferred = event as BeforeInstallPromptEvent;
  changed();
});
window.addEventListener("appinstalled", () => {
  deferred = null;
  installed = true;
  changed();
});

/** "ready": the browser will install on request. "installed": done this visit. "none": neither. */
export type InstallState = "ready" | "installed" | "none";

export function useInstallState(): InstallState {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    () => (deferred ? "ready" : installed ? "installed" : "none"),
  );
}

/** Shows the browser's install dialog. Must run from a click. */
export async function promptInstall(): Promise<"accepted" | "dismissed" | "unavailable"> {
  const event = deferred;
  if (!event) return "unavailable";
  deferred = null; // each event can prompt only once
  changed();
  await event.prompt();
  return (await event.userChoice).outcome;
}

/** Already running as an installed app. */
export const isStandalone = () =>
  matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;

/** iPhone/iPad Safari: no install event, but Share → Add to Home Screen works. */
export const isIosSafari = () => {
  const ua = navigator.userAgent;
  // iPadOS Safari presents itself as a Mac; a touch screen gives it away.
  const apple = /iphone|ipad|ipod/i.test(ua) || (/macintosh/i.test(ua) && navigator.maxTouchPoints > 1);
  return apple && /safari/i.test(ua) && !/crios|fxios|edgios|chrome|android/i.test(ua);
};
