import type { Cart } from "@zesto/shared";
import { ApiError } from "../../api/client";
import { toast } from "../../components/toast/toastStore";
import { fetchCart, saveCart } from "./api";
import { useCartStore } from "./cartStore";

/** Quiet time after the last change before saving, so tapping + five times sends one request. */
const SAVE_DELAY_MS = 400;

/**
 * Keeps the signed-in user's cart on the server. On start, whichever copy changed last wins: this
 * device's (pushed up) or the server's (taken down). After that every local change is saved.
 * Returns a function that stops syncing.
 */
export function startCartSync(): () => void {
  let stopped = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let applyingServerCopy = false;

  const adopt = (cart: Cart) => {
    applyingServerCopy = true; // not a local edit: don't save it straight back
    try {
      useCartStore.getState().adopt(cart);
    } finally {
      applyingServerCopy = false;
    }
  };

  async function save() {
    timer = undefined;
    const { restaurant, items, updatedAt } = useCartStore.getState();
    try {
      const saved = await saveCart(restaurant, items);
      if (stopped) return;
      if (saved.items.length < items.length) toast.error("Some dishes in your cart are no longer on the menu.");
      // Take the server's prices and timestamp, unless the cart changed again meanwhile (that change saves next).
      if (useCartStore.getState().updatedAt === updatedAt) adopt(saved);
    } catch (err) {
      if (stopped || (err instanceof ApiError && err.status === 401)) return; // signed out: nothing to save to
      const rejected = err instanceof ApiError && err.status >= 400 && err.status < 500;
      if (rejected) {
        // The server won't take this cart (say, its restaurant is gone): fall back to the server's copy.
        const server = await fetchCart().catch(() => null);
        if (server && !stopped) {
          adopt(server);
          toast.error("Your cart was updated to match the menu.");
          return;
        }
      }
      toast.error("We couldn't save your cart to your account. It's still kept on this device.");
    }
  }

  const unsubscribe = useCartStore.subscribe((state, previous) => {
    const edited = state.items !== previous.items || state.restaurant !== previous.restaurant;
    if (!edited || applyingServerCopy || stopped) return;
    clearTimeout(timer);
    timer = setTimeout(() => void save(), SAVE_DELAY_MS);
  });

  void (async () => {
    try {
      const server = await fetchCart();
      if (stopped) return;
      const serverTime = server.updatedAt ? Date.parse(server.updatedAt) : 0;
      if (useCartStore.getState().updatedAt > serverTime) await save();
      else adopt(server);
    } catch {
      // Offline or the server's down: keep the local cart; the next change tries again.
    }
  })();

  return () => {
    stopped = true;
    clearTimeout(timer);
    unsubscribe();
  };
}
