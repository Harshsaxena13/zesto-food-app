import type { Page } from "@zesto/shared";

/** Shared options for cursor-paginated lists: the next page starts at the last page's cursor. */
export const cursorPages = {
  initialPageParam: undefined as string | undefined,
  getNextPageParam: (page: Page<unknown>) => page.nextCursor ?? undefined,
};

