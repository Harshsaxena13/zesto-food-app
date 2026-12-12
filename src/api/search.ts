import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { SearchResultsSchema } from "@zesto/shared";
import { apiFetch } from "./client";

/** The API rejects shorter queries. */
export const SEARCH_MIN_LENGTH = 2;

export const searchKeys = {
  results: (q: string, limit: number) => ["search", q, { limit }] as const,
};

/** GET /search for restaurants and dishes; keeps the previous results on screen while the next load. */
export function useSearch(q: string, { limit = 5 }: { limit?: number } = {}) {
  return useQuery({
    queryKey: searchKeys.results(q, limit),
    queryFn: ({ signal }) => apiFetch("/search", SearchResultsSchema, { query: { q, limit }, signal }),
    enabled: q.length >= SEARCH_MIN_LENGTH,
    placeholderData: keepPreviousData,
  });
}
