import type { Order, OrderStatus } from "@zesto/shared";

export const STATUS_LABEL: Record<OrderStatus, string> = {
  placed: "Placed",
  confirmed: "Confirmed",
  preparing: "Preparing",
  out_for_delivery: "On the way",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

/** The big line at the top of an order page, and the sentence under it. */
export function headline(order: Order): { title: string; detail: string } {
  const restaurant = order.restaurant.name;
  switch (order.status) {
    case "placed":
      return { title: "Order placed", detail: `Waiting for ${restaurant} to confirm it.` };
    case "confirmed":
      return { title: "Order confirmed", detail: `${restaurant} has accepted your order.` };
    case "preparing":
      return { title: "Being prepared", detail: `${restaurant} is cooking your food.` };
    case "out_for_delivery":
      return { title: "On the way", detail: `${order.rider?.name ?? "Your rider"} is bringing it to you.` };
    case "delivered":
      return { title: "Delivered", detail: "Enjoy your meal!" };
    case "cancelled":
      return { title: "Order cancelled", detail: `This order from ${restaurant} won't be delivered.` };
  }
}

// Times are shown in India time, like delivery slots.
const time = new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", hour: "numeric", minute: "2-digit" });
const dateTime = new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
const day = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" });

/** "7:42 pm", or "Tomorrow, 7:42 pm" / "21 Nov, 7:42 pm" when not today. */
export function formatTime(iso: string, now = new Date()) {
  const at = new Date(iso);
  if (day.format(at) === day.format(now)) return time.format(at);
  const tomorrow = new Date(now.getTime() + 24 * 60 * 60_000);
  return day.format(at) === day.format(tomorrow) ? `Tomorrow, ${time.format(at)}` : dateTime.format(at);
}

/** "20 Nov, 7:42 pm" */
export const formatDateTime = (iso: string) => dateTime.format(new Date(iso));

/** Short reference to quote to support. */
export const orderRef = (id: string) => id.slice(-8).toUpperCase();
