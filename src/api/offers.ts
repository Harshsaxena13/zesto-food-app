import { useInfiniteQuery } from "@tanstack/react-query";
import { OfferListItemSchema, pageSchema } from "@zesto/shared";
import { apiFetch } from "./client";
import { cursorPages } from "./pages";

const OfferPageSchema = pageSchema(OfferListItemSchema);

export const offerKeys = {
  list: (limit?: number) => ["offers", { limit }] as const,
};

/** GET /offers: every restaurant offer, best-rated restaurants first. */
export function useOffers({ limit }: { limit?: number } = {}) {
  return useInfiniteQuery({
    queryKey: offerKeys.list(limit),
    queryFn: ({ pageParam, signal }) =>
      apiFetch("/offers", OfferPageSchema, { query: { limit, cursor: pageParam }, signal }),
    ...cursorPages,
  });
}
