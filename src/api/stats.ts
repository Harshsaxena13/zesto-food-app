import { useQuery } from "@tanstack/react-query";
import { StatsSchema } from "@zesto/shared";
import { apiFetch } from "./client";

export const statsKeys = {
  all: ["stats"] as const,
};

/** GET /stats: catalogue-wide headline numbers. They change slowly, so they stay fresh for 5 minutes. */
export function useStats() {
  return useQuery({
    queryKey: statsKeys.all,
    queryFn: ({ signal }) => apiFetch("/stats", StatsSchema, { signal }),
    staleTime: 5 * 60_000,
  });
}
