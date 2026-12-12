import type { AuthUser } from "@zesto/shared";
import { type QueryClient, useQuery, useQueryClient } from "@tanstack/react-query";
import { type ReactNode, useEffect, useMemo } from "react";
import { onSessionEnded } from "../../api/client";
import { authKeys, fetchMe, login, logout, signup } from "./api";
import { AuthContext, type AuthContextValue } from "./authContext";

/** Forgets everything cached about the signed-in account: profile, addresses, favourites, orders. */
function clearAccountData(queryClient: QueryClient) {
  queryClient.removeQueries({ queryKey: ["me"] });
  queryClient.removeQueries({ queryKey: ["orders"] });
}

/** Knows who's signed in. The session itself lives in httpOnly cookies the page can't read. */
export default function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const me = useQuery({
    queryKey: authKeys.me,
    queryFn: ({ signal }) => fetchMe(signal),
    // Changes only through this provider, or when a refresh finds the session over.
    staleTime: Infinity,
  });

  useEffect(
    () =>
      onSessionEnded(() => {
        queryClient.setQueryData(authKeys.me, null);
        clearAccountData(queryClient);
      }),
    [queryClient],
  );

  const { data, error, isPending, isError, isFetching, refetch } = me;
  const value = useMemo<AuthContextValue>(() => {
    const signedIn = (user: AuthUser) => {
      clearAccountData(queryClient); // another account may have used this tab
      queryClient.setQueryData(authKeys.me, user);
      return user;
    };
    return {
      status: isPending || (isError && isFetching) ? "loading" : isError ? "error" : data ? "signedIn" : "signedOut",
      user: data ?? null,
      error,
      retry: () => void refetch(),
      login: (input) => login(input).then(signedIn),
      signup: (input) => signup(input).then(signedIn),
      logout: async () => {
        await logout();
        queryClient.setQueryData(authKeys.me, null);
        clearAccountData(queryClient);
      },
    };
  }, [data, error, isPending, isError, isFetching, refetch, queryClient]);

  return <AuthContext value={value}>{children}</AuthContext>;
}
