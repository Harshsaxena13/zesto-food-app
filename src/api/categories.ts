import { useInfiniteQuery } from "@tanstack/react-query";
import { CategorySchema, pageSchema } from "@zesto/shared";
import { apiFetch } from "./client";
import { cursorPages } from "./pages";

const CategoryPageSchema = pageSchema(CategorySchema);

export const categoryKeys = {
  list: (limit?: number) => ["categories", { limit }] as const,
};

/** GET /categories: cuisines by number of restaurants. Names work as useRestaurants({ cuisine }). */
export function useCategories({ limit }: { limit?: number } = {}) {
  return useInfiniteQuery({
    queryKey: categoryKeys.list(limit),
    queryFn: ({ pageParam, signal }) =>
      apiFetch("/categories", CategoryPageSchema, { query: { limit, cursor: pageParam }, signal }),
    ...cursorPages,
  });
}
