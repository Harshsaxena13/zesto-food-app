import { useInfiniteQuery } from "@tanstack/react-query";
import { DishResultSchema, pageSchema } from "@zesto/shared";
import { apiFetch } from "./client";
import { cursorPages } from "./pages";

const DishPageSchema = pageSchema(DishResultSchema);

export const dishKeys = {
  trending: (limit?: number) => ["dishes", "trending", { limit }] as const,
};

/** GET /dishes/trending: most-ordered dishes that can be ordered now. */
export function useTrendingDishes({ limit }: { limit?: number } = {}) {
  return useInfiniteQuery({
    queryKey: dishKeys.trending(limit),
    queryFn: ({ pageParam, signal }) =>
      apiFetch("/dishes/trending", DishPageSchema, { query: { limit, cursor: pageParam }, signal }),
    ...cursorPages,
  });
}
