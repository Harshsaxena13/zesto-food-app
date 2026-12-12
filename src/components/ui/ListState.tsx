import type { ComponentProps, ReactNode } from "react";
import EmptyState from "./EmptyState";
import ErrorState from "./ErrorState";

interface QueryStatus {
  isPending: boolean;
  isError: boolean;
  isFetching: boolean;
  error: Error | null;
  refetch: () => unknown;
}

interface ListStateProps<T> {
  query: QueryStatus;
  items: T[] | undefined;
  /** Placeholder layout shown while the first page loads. */
  skeleton: ReactNode;
  loadingLabel: string;
  errorTitle: string;
  empty: ComponentProps<typeof EmptyState>;
  children: (items: T[]) => ReactNode;
}

/** A query-backed list: skeleton while loading, error with retry, empty state, or the items. */
export default function ListState<T>({
  query,
  items,
  skeleton,
  loadingLabel,
  errorTitle,
  empty,
  children,
}: ListStateProps<T>) {
  if (query.isPending) {
    return (
      <div role="status" aria-label={loadingLabel}>
        {skeleton}
      </div>
    );
  }
  // A failed background refresh keeps showing what was already loaded.
  if (query.isError && !items?.length) {
    return <ErrorState title={errorTitle} error={query.error} onRetry={() => query.refetch()} retrying={query.isFetching} />;
  }
  if (!items?.length) return <EmptyState {...empty} />;
  return children(items);
}
