import { type Order, type OrderStatusEvent, OrderStatusEventSchema, RiderLocationEventSchema, SOCKET_EVENTS } from "@zesto/shared";
import { type QueryClient, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { watchOrder } from "../../realtime/socket";
import { orderKeys } from "./api";

/** The order with a status change applied (as the API would now return it). */
export function withStatus(order: Order, { status, at, estimatedDeliveryAt, rider }: OrderStatusEvent): Order {
  return {
    ...order,
    status,
    statusHistory: order.statusHistory.some((h) => h.status === status) ? order.statusHistory : [...order.statusHistory, { status, at }],
    estimatedDeliveryAt,
    rider,
  };
}

/** Applies an order:status event to the cached order (if any) and marks the order list stale. */
export function applyStatusEvent(queryClient: QueryClient, event: OrderStatusEvent) {
  queryClient.setQueryData<Order>(orderKeys.detail(event.orderId), (order) => order && withStatus(order, event));
  void queryClient.invalidateQueries({ queryKey: orderKeys.list() });
}

/**
 * While `active`, applies the order's live updates (order:status, rider:location) to its cached
 * copy, so every component showing it updates. After any reconnect it refetches the order, in case
 * anything was missed in between.
 */
export function useOrderTracking(orderId: string, active: boolean) {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!active) return;
    const { socket, stop } = watchOrder(orderId);
    const patch = (update: (order: Order) => Order) =>
      queryClient.setQueryData<Order>(orderKeys.detail(orderId), (order) => order && update(order));

    const onStatus = (payload: unknown) => {
      const event = OrderStatusEventSchema.safeParse(payload);
      if (event.success && event.data.orderId === orderId) applyStatusEvent(queryClient, event.data);
    };
    const onRider = (payload: unknown) => {
      const event = RiderLocationEventSchema.safeParse(payload);
      if (!event.success || event.data.orderId !== orderId) return;
      const { location, at } = event.data;
      patch((order) => (order.rider ? { ...order, rider: { ...order.rider, location, updatedAt: at } } : order));
    };
    // Every connection after the first (Socket.IO's own retries, or ours after a session refresh) may
    // have missed updates: refetch the order to catch up.
    let connectedBefore = socket.connected;
    const onConnect = () => {
      if (connectedBefore) void queryClient.invalidateQueries({ queryKey: orderKeys.detail(orderId) });
      connectedBefore = true;
    };

    socket.on(SOCKET_EVENTS.orderStatus, onStatus);
    socket.on(SOCKET_EVENTS.riderLocation, onRider);
    socket.on("connect", onConnect);
    return () => {
      socket.off(SOCKET_EVENTS.orderStatus, onStatus);
      socket.off(SOCKET_EVENTS.riderLocation, onRider);
      socket.off("connect", onConnect);
      stop();
    };
  }, [orderId, active, queryClient]);
}
