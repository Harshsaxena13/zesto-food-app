import { type AuthUser, AuthResponseSchema, type LoginInput, MeResponseSchema, type SignupInput } from "@zesto/shared";
import { z } from "zod";
import { ApiError, apiFetch } from "../../api/client";

export const authKeys = {
  me: ["auth", "me"] as const,
};

const post = (path: string, body?: unknown) =>
  apiFetch(path, AuthResponseSchema, { method: "POST", body }).then((res) => res.user);

export const login = (input: LoginInput) => post("/auth/login", input);
export const signup = (input: SignupInput) => post("/auth/signup", input);
export const logout = () => apiFetch("/auth/logout", z.undefined(), { method: "POST" });

/** The signed-in user, or null when there's no session (apiFetch has already tried a refresh). */
export async function fetchMe(signal?: AbortSignal): Promise<AuthUser | null> {
  try {
    return (await apiFetch("/auth/me", MeResponseSchema, { signal })).user;
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) return null;
    throw err;
  }
}
