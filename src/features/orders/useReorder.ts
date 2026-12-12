import type { Order } from "@zesto/shared";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useNavigate } from "react-router";
import { errorMessage } from "../../api/client";
import { fetchRestaurant, restaurantKeys } from "../../api/restaurants";
import { toast } from "../../components/toast/toastStore";
import { type DishQty, addManyToCart, toCartDish } from "../cart/cartStore";

/**
 * Puts a past order's dishes back in the cart, at today's menu prices. Dishes no longer on the menu
 * or sold out are left out (and the customer told). A cart from another restaurant asks first.
 */
export function useReorder() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [busyId, setBusyId] = useState<string | null>(null);

  const reorder = async (order: Order) => {
    setBusyId(order.id);
    try {
      const { slug } = order.restaurant;
      const restaurant = await queryClient.fetchQuery({
        queryKey: restaurantKeys.detail(slug),
        queryFn: ({ signal }) => fetchRestaurant(slug, signal),
        staleTime: 30_000,
      });
      if (!restaurant.isOpen) return void toast.error(`${restaurant.name} isn't taking orders right now.`);

      const dishes = restaurant.menu.flatMap((section) => section.items);
      const lines: DishQty[] = order.items.flatMap(({ menuItemId, name, qty }) => {
        // By id, or by name if the menu was rebuilt since.
        const dish = dishes.find((d) => d.id === menuItemId) ?? dishes.find((d) => d.name === name);
        return dish?.isAvailable ? [{ dish: toCartDish(dish), qty }] : [];
      });
      if (lines.length === 0) return void toast.error("None of those dishes are available right now.");

      const missing = order.items.length - lines.length;
      const result = addManyToCart({ slug: restaurant.slug, name: restaurant.name }, lines);
      if (result === "added") {
        navigate("/cart");
        toast.success(missing > 0 ? `Added ${lines.length} dishes. ${missing} ${missing === 1 ? "isn't" : "aren't"} available today.` : "Your order is back in the cart.");
      }
      // "needs-replace": the Replace cart? dialog takes it from here.
    } catch (err) {
      toast.error(errorMessage(err, "We couldn't reorder that. Please try again."));
    } finally {
      setBusyId(null);
    }
  };

  return { reorder, busyId };
}
