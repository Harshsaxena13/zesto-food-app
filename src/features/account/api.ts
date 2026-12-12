import {
  type Address,
  type AddressInput,
  AddressListSchema,
  AddressResponseSchema,
  type FavoriteIds,
  FavoriteIdsSchema,
  type FavoriteKind,
  type Favorites,
  FavoritesSchema,
  NewsletterResponseSchema,
  type ProfileUpdate,
  ProfileResponseSchema,
} from "@zesto/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { apiFetch, errorMessage } from "../../api/client";
import { toast } from "../../components/toast/toastStore";
import { authKeys } from "../auth/api";
import { useAuth } from "../auth/authContext";

// Everything about the signed-in account lives under ["me", …], so signing out can drop it in one go.
export const accountKeys = {
  profile: ["me", "profile"] as const,
  addresses: ["me", "addresses"] as const,
  favoriteIds: ["me", "favorites", "ids"] as const,
  favorites: ["me", "favorites", "list"] as const,
};

const useSignedIn = () => useAuth().status === "signedIn";

// ── Profile ───────────────────────────────────────────────────────────────────

/** GET /me. Idle until someone is signed in. */
export function useProfile() {
  return useQuery({
    queryKey: accountKeys.profile,
    queryFn: ({ signal }) => apiFetch("/me", ProfileResponseSchema, { signal }).then((r) => r.profile),
    enabled: useSignedIn(),
  });
}

/** PATCH /me. Keeps the signed-in user's name (shown in the header) in step. */
export function useUpdateProfile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (update: ProfileUpdate) => apiFetch("/me", ProfileResponseSchema, { method: "PATCH", body: update }).then((r) => r.profile),
    onSuccess: (profile) => {
      queryClient.setQueryData(accountKeys.profile, profile);
      queryClient.setQueryData(authKeys.me, (user: object | null | undefined) => user && { ...user, name: profile.name });
    },
  });
}

// ── Addresses ─────────────────────────────────────────────────────────────────

/** GET /me/addresses: the default first. */
export function useAddresses() {
  return useQuery({
    queryKey: accountKeys.addresses,
    queryFn: ({ signal }) => apiFetch("/me/addresses", AddressListSchema, { signal }).then((r) => r.addresses),
  });
}

/** Saves a new address, or (with `id`) replaces an existing one. */
export function useSaveAddress() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id?: string; input: AddressInput }) =>
      apiFetch(id ? `/me/addresses/${id}` : "/me/addresses", AddressResponseSchema, { method: id ? "PUT" : "POST", body: input }).then(
        (r) => r.address,
      ),
    onSuccess: (address) =>
      queryClient.setQueryData(accountKeys.addresses, (list: Address[] = []) =>
        list.some((a) => a.id === address.id) ? list.map((a) => (a.id === address.id ? address : a)) : [...list, address],
      ),
  });
}

export function useSetDefaultAddress() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiFetch(`/me/addresses/${id}/default`, AddressListSchema, { method: "POST" }).then((r) => r.addresses),
    onSuccess: (addresses) => queryClient.setQueryData(accountKeys.addresses, addresses),
  });
}

export function useDeleteAddress() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiFetch(`/me/addresses/${id}`, z.undefined(), { method: "DELETE" }),
    // The server may have picked a new default: reload the list.
    onSuccess: () => queryClient.invalidateQueries({ queryKey: accountKeys.addresses }),
  });
}

// ── Favourites ────────────────────────────────────────────────────────────────

/** Which restaurants and dishes are saved: drives every heart. Idle while signed out. */
export function useFavoriteIds() {
  return useQuery({
    queryKey: accountKeys.favoriteIds,
    queryFn: ({ signal }) => apiFetch("/me/favorites/ids", FavoriteIdsSchema, { signal }),
    enabled: useSignedIn(),
    staleTime: 5 * 60_000,
  });
}

/** The saved restaurants and dishes themselves, for the favourites page. */
export function useFavorites() {
  return useQuery({
    queryKey: accountKeys.favorites,
    queryFn: ({ signal }) => apiFetch("/me/favorites", FavoritesSchema, { signal }),
  });
}

/** Saves or unsaves, updating hearts (and the favourites page) at once and undoing it if the request fails. */
export function useToggleFavorite() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ kind, id, save }: { kind: FavoriteKind; id: string; save: boolean }) =>
      apiFetch(`/me/favorites/${kind}/${id}`, z.undefined(), { method: save ? "PUT" : "DELETE" }),
    onMutate: async ({ kind, id, save }) => {
      await queryClient.cancelQueries({ queryKey: ["me", "favorites"] });
      const ids = queryClient.getQueryData<FavoriteIds>(accountKeys.favoriteIds);
      const list = queryClient.getQueryData<Favorites>(accountKeys.favorites);
      queryClient.setQueryData<FavoriteIds>(accountKeys.favoriteIds, (old) =>
        old && { ...old, [kind]: save ? [id, ...old[kind].filter((x) => x !== id)] : old[kind].filter((x) => x !== id) },
      );
      if (!save) {
        queryClient.setQueryData<Favorites>(accountKeys.favorites, (old) =>
          old && { ...old, [kind]: (old[kind] as { id: string }[]).filter((item) => item.id !== id) },
        );
      }
      return { ids, list };
    },
    onError: (err, _vars, saved) => {
      queryClient.setQueryData(accountKeys.favoriteIds, saved?.ids);
      queryClient.setQueryData(accountKeys.favorites, saved?.list);
      toast.error(errorMessage(err, "We couldn't update your favourites. Please try again."));
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["me", "favorites"] }),
  });
}

// ── Newsletter ────────────────────────────────────────────────────────────────

/** POST /newsletter */
export const subscribeToNewsletter = (email: string) =>
  apiFetch("/newsletter", NewsletterResponseSchema, { method: "POST", body: { email } });
