import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import {
  RestaurantDetailSchema,
  type RestaurantListQuerySchema,
  RestaurantSummarySchema,
  pageSchema,
} from "@zesto/shared";
import type { z } from "zod";
import { apiFetch } from "./client";
import { cursorPages } from "./pages";

const RestaurantPageSchema = pageSchema(RestaurantSummarySchema);

/** GET /restaurants filters; the hook manages the cursor. */
export type RestaurantFilters = Partial<Omit<z.output<typeof RestaurantListQuerySchema>, "cursor">>;

export const restaurantKeys = {
  all: ["restaurants"] as const,
  list: (filters: RestaurantFilters) => [...restaurantKeys.all, "list", filters] as const,
  detail: (slug: string) => [...restaurantKeys.all, "detail", slug] as const,
};

export function useRestaurants(filters: RestaurantFilters = {}) {
  return useInfiniteQuery({
    queryKey: restaurantKeys.list(filters),
    queryFn: ({ pageParam, signal }) =>
      apiFetch("/restaurants", RestaurantPageSchema, { query: { ...filters, cursor: pageParam }, signal }),
    ...cursorPages,
  });
}

/** GET /restaurants/:slug: the restaurant and its menu. */
export const fetchRestaurant = (slug: string, signal?: AbortSignal) =>
  apiFetch(`/restaurants/${encodeURIComponent(slug)}`, RestaurantDetailSchema, { signal });

export function useRestaurant(slug: string) {
  return useQuery({
    queryKey: restaurantKeys.detail(slug),
    queryFn: ({ signal }) => fetchRestaurant(slug, signal),
  });
}
