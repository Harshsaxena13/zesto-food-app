import type { AuthUser, LoginInput, SignupInput } from "@zesto/shared";
import { createContext, use } from "react";

/** `loading` until the first check of the session; `error` when that check couldn't reach the API. */
export type AuthStatus = "loading" | "signedIn" | "signedOut" | "error";

export interface AuthContextValue {
  status: AuthStatus;
  user: AuthUser | null;
  error: Error | null;
  /** Checks the session again after an error. */
  retry: () => void;
  /** Resolve with the user once signed in; reject with an ApiError. */
  login: (input: LoginInput) => Promise<AuthUser>;
  signup: (input: SignupInput) => Promise<AuthUser>;
  /** Rejects, leaving the user signed in, if the server couldn't be told. */
  logout: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const auth = use(AuthContext);
  if (!auth) throw new Error("useAuth must be used inside <AuthProvider>");
  return auth;
}

/** Router state RequireAuth leaves for the login page: where to return after signing in. */
export interface AuthRedirectState {
  from?: string;
}

/** The page to land on after signing in: the guarded page that sent us to log in, else home. */
export function redirectTarget(state: unknown): string {
  const from = (state as AuthRedirectState | null)?.from;
  // In-app paths only ("//host" would leave the site).
  return typeof from === "string" && from.startsWith("/") && !from.startsWith("//") ? from : "/";
}
