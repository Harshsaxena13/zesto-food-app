import { type Order, OrderResponseSchema, OrderSchema, pageSchema } from "@zesto/shared";
import { queryOptions, useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { apiFetch } from "../../api/client";
import { cursorPages } from "../../api/pages";

const OrderPageSchema = pageSchema(OrderSchema);

export const orderKeys = {
  all: ["orders"] as const,
  list: () => [...orderKeys.all, "list"] as const,
  detail: (id: string) => [...orderKeys.all, "detail", id] as const,
};

/** Orders still on their way to the customer. */
export const isActive = (order: Pick<Order, "status">) => order.status !== "delivered" && order.status !== "cancelled";

/** GET /orders/:id: one of the signed-in user's orders. */
export const orderQuery = (id: string) =>
  queryOptions({
    queryKey: orderKeys.detail(id),
    queryFn: ({ signal }) => apiFetch(`/orders/${encodeURIComponent(id)}`, OrderResponseSchema, { signal }).then((r) => r.order),
  });

export function useOrder(id: string) {
  return useQuery(orderQuery(id));
}

/** GET /orders: newest first, a page at a time. */
export function useOrders() {
  return useInfiniteQuery({
    queryKey: orderKeys.list(),
    queryFn: ({ pageParam, signal }) => apiFetch("/orders", OrderPageSchema, { query: { limit: 10, cursor: pageParam }, signal }),
    ...cursorPages,
  });
}
