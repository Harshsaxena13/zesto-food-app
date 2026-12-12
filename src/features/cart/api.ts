import { type CartLine, type CartRestaurant, CartSchema, type CartUpdate } from "@zesto/shared";
import { apiFetch } from "../../api/client";

/** GET /cart: the signed-in user's cart, priced from the current menu. */
export const fetchCart = (signal?: AbortSignal) => apiFetch("/cart", CartSchema, { signal });

/** PUT /cart: replaces the signed-in user's cart. Only ids and quantities are sent; the server prices them. */
export function saveCart(restaurant: CartRestaurant | null, items: CartLine[]) {
  const body: CartUpdate = {
    restaurantSlug: items.length > 0 ? (restaurant?.slug ?? null) : null,
    items: items.map(({ menuItemId, qty }) => ({ menuItemId, qty })),
  };
  return apiFetch("/cart", CartSchema, { method: "PUT", body });
}
