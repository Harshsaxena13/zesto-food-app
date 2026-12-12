import { OrderStatusEventSchema, SOCKET_EVENTS } from "@zesto/shared";
import { isPermissionGranted, requestPermission, sendNotification } from "@tauri-apps/plugin-notification";
import { openUrl } from "@tauri-apps/plugin-opener";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { useAuth } from "../features/auth/authContext";
import { orderQuery } from "../features/orders/api";
import { formatTime, headline } from "../features/orders/orderFormat";
import { applyStatusEvent, withStatus } from "../features/orders/useOrderTracking";
import { watchMyOrders } from "../realtime/socket";

// Only in the Tauri desktop app (loaded from App.tsx when __DESKTOP__): native notifications for
// order status changes, and links to other sites opened in the default browser.

/** `tauri dev` also serves the app to ordinary browsers, which have none of this. */
const inTauri = () => "isTauri" in globalThis;

export default function DesktopShell() {
  const { status } = useAuth();
  useExternalLinks();
  return inTauri() && status === "signedIn" ? <OrderNotifications /> : null;
}

/** Asks once (the OS remembers the answer); resolves whether notifications may be shown. */
async function notificationsAllowed(): Promise<boolean> {
  if (await isPermissionGranted()) return true;
  return (await requestPermission()) === "granted";
}

/** A native notification for every status change of any of the customer's orders, open or not. */
function OrderNotifications() {
  const queryClient = useQueryClient();

  useEffect(() => {
    const allowed = notificationsAllowed().catch(() => false);
    const { socket, stop } = watchMyOrders();
    const notified = new Set<string>();

    const onStatus = async (payload: unknown) => {
      const parsed = OrderStatusEventSchema.safeParse(payload);
      if (!parsed.success) return;
      const event = parsed.data;
      applyStatusEvent(queryClient, event);

      const key = `${event.orderId}:${event.status}`;
      if (notified.has(key)) return; // one notification per change, even if it arrives twice
      notified.add(key);
      if (!(await allowed)) return;

      // The restaurant's name (for the text) comes with the order: cached, or fetched once.
      const order = await queryClient.fetchQuery(orderQuery(event.orderId)).catch(() => null);
      if (!order) return;
      const { title, detail } = headline(withStatus(order, event));
      const eta = event.status === "out_for_delivery" && event.estimatedDeliveryAt ? ` Arriving by ${formatTime(event.estimatedDeliveryAt)}.` : "";
      sendNotification({ title: `${title} · ${order.restaurant.name}`, body: detail + eta });
    };

    socket.on(SOCKET_EVENTS.orderStatus, onStatus);
    return () => {
      socket.off(SOCKET_EVENTS.orderStatus, onStatus);
      stop();
    };
  }, [queryClient]);

  return null;
}

/**
 * Links to other sites (map attribution, mailto:, tel:) open in the default browser rather than
 * replacing the app in its own window. In-app links are left to the router.
 */
function useExternalLinks() {
  useEffect(() => {
    if (!inTauri()) return;
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0) return;
      const link = event.target instanceof Element ? event.target.closest("a[href]") : null;
      if (!(link instanceof HTMLAnchorElement)) return;
      const url = new URL(link.href, location.href);
      // Not by origin: on the app's own tauri:// scheme, and for mailto: links, that's "null".
      if (url.protocol === location.protocol && url.host === location.host) return;
      event.preventDefault();
      // Allowed: https, mailto and tel (src-tauri/capabilities/desktop.json); anything else does nothing.
      openUrl(url.href).catch(() => {});
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);
}
