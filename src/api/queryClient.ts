import { QueryClient, onlineManager } from "@tanstack/react-query";
import { ApiError } from "./client";

// TanStack Query assumes it starts online and only listens for changes, so an app opened while
// offline would never see the connection "come back" and refetch. navigator.onLine is unreliable
// when true, but false does mean offline.
if (!navigator.onLine) onlineManager.setOnline(false);

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      refetchOnWindowFocus: false,
      // Offline, still make the request: the service worker may answer it from its cache
      // (restaurants, menus, offers). Anything it hasn't saved shows the error state, and is
      // fetched again when the connection is back (refetchOnReconnect).
      networkMode: "offlineFirst",
      // Retry network and server errors once (not while offline); a 4xx won't change on retry.
      retry: (failureCount, error) =>
        failureCount < 1 && navigator.onLine && !(error instanceof ApiError && error.status >= 400 && error.status < 500),
    },
    mutations: {
      // Offline, fail straight away with "Can't reach Zesto…" rather than queueing the action
      // (an order or a payment) to fire whenever the connection returns.
      networkMode: "always",
    },
  },
});
