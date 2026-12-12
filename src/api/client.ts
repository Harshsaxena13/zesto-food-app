import { ApiErrorSchema, type ErrorCode } from "@zesto/shared";
import type { z } from "zod";
import { API_URL } from "../config";

export type ClientErrorCode = ErrorCode | "NETWORK_ERROR" | "INVALID_RESPONSE";

/** A failed API call: an error response, no response at all, or a response that doesn't match its schema. */
export class ApiError extends Error {
  readonly status: number;
  readonly code: ClientErrorCode;

  constructor(status: number, code: ClientErrorCode, message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

export type QueryParams = Record<string, string | number | boolean | undefined>;

interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  query?: QueryParams;
  body?: unknown;
  signal?: AbortSignal;
  /** What the response should be; JSON unless said otherwise. */
  accept?: string;
}

let desktopFetch: Promise<typeof fetch> | undefined;
/**
 * The browser's fetch, or in the desktop app the Tauri HTTP plugin's. Its requests are made by the
 * app itself, which keeps the session cookies (the webview's own origin couldn't use them: they're
 * SameSite=Lax cookies of the API's site) and stores them between launches.
 */
function platformFetch(input: URL, init: RequestInit): Promise<Response> {
  // (`tauri dev` also serves the desktop build to ordinary browsers, which use their own fetch.)
  if (!__DESKTOP__ || !("isTauri" in globalThis)) return fetch(input, init);
  desktopFetch ??= import("@tauri-apps/plugin-http").then((http) => http.fetch);
  return desktopFetch.then((tauriFetch) => tauriFetch(input, init));
}

/** Sends one request with the session cookies. Throws only when there's no response at all. */
async function send(path: string, { method = "GET", query = {}, body, signal, accept = "application/json" }: RequestOptions): Promise<Response> {
  const url = new URL(API_URL + path);
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined) url.searchParams.set(key, String(value));
  }
  try {
    return await platformFetch(url, {
      method,
      credentials: "include",
      headers: { Accept: accept, ...(body === undefined ? {} : { "Content-Type": "application/json" }) },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
    });
  } catch (err) {
    if (signal?.aborted) throw err; // cancelled by TanStack Query, not a failure
    throw new ApiError(0, "NETWORK_ERROR", "Can't reach Zesto right now. Check your connection and try again.", {
      cause: err,
    });
  }
}

// ── Session refresh ──────────────────────────────────────────────────────────

/** A 401 from these means wrong credentials or no session, never an access token that merely expired. */
const NO_REFRESH = new Set(["/auth/login", "/auth/signup", "/auth/refresh", "/auth/logout"]);

const sessionEndedListeners = new Set<() => void>();

/** Calls `listener` whenever a refresh finds the session over (expired, revoked or signed out elsewhere). */
export function onSessionEnded(listener: () => void): () => void {
  sessionEndedListeners.add(listener);
  return () => {
    sessionEndedListeners.delete(listener);
  };
}

/** Runs `task` holding a lock shared by every tab of this origin, where the browser supports it. */
function withTabLock<T>(name: string, task: () => Promise<T>): Promise<T> {
  // Web Locks exist only in secure contexts (https, localhost); elsewhere tabs fall back to racing.
  return typeof navigator.locks?.request === "function" ? navigator.locks.request(name, task) : task();
}

let refreshing: Promise<boolean> | undefined;

/**
 * Swaps the refresh cookie for new tokens; resolves true while the session lives on. Callers in a tab
 * share one request, and tabs take turns: they share cookies, and each refresh token works only once
 * (the server treats a second use as theft and ends the session).
 */
export function refreshSession(): Promise<boolean> {
  refreshing ??= withTabLock("zesto:auth-refresh", async () => {
    const response = await send("/auth/refresh", { method: "POST" });
    await response.body?.cancel(); // only the status matters; the new tokens arrived as cookies
    if (response.status === 401) sessionEndedListeners.forEach((listener) => listener());
    return response.ok;
  })
    .catch(() => false) // offline: the session may well be fine
    .finally(() => {
      refreshing = undefined;
    });
  return refreshing;
}

/**
 * Calls the Zesto API, sending cookies (credentials: "include"), and validates the JSON response
 * against `schema`. Anything other than a valid 2xx body throws an ApiError. A 401 triggers one
 * session refresh and a retry, so an expired 15-minute access token never reaches the caller.
 */
export async function apiFetch<S extends z.ZodType>(
  path: string,
  schema: S,
  options: RequestOptions = {},
): Promise<z.output<S>> {
  const response = await sendRefreshing(path, options);
  // 204 No Content (and any non-JSON body) parses as undefined.
  const json: unknown = await response.json().catch(() => undefined);
  if (!response.ok) throw errorFrom(response, json);
  const data = schema.safeParse(json);
  if (!data.success) {
    throw new ApiError(response.status, "INVALID_RESPONSE", "The server sent an unexpected response.", { cause: data.error });
  }
  return data.data;
}

/** Sends; on a 401 (access token expired) refreshes the session once and sends again. */
async function sendRefreshing(path: string, options: RequestOptions): Promise<Response> {
  const response = await send(path, options);
  if (response.status !== 401 || NO_REFRESH.has(path) || !(await refreshSession())) return response;
  await response.body?.cancel();
  return send(path, options);
}

/** The ApiError for an error response and its parsed body. */
function errorFrom(response: Response, json: unknown): ApiError {
  const error = ApiErrorSchema.safeParse(json);
  return error.success
    ? new ApiError(response.status, error.data.error.code, error.data.error.message)
    : new ApiError(response.status, "INTERNAL_ERROR", `The server responded with ${response.status}.`);
}

/**
 * POSTs `body` and returns the response for the caller to read as it streams (Server-Sent Events),
 * with apiFetch's cookies, session refresh and errors: anything but a 2xx throws an ApiError.
 */
export async function apiStream(path: string, body: unknown, signal?: AbortSignal): Promise<Response> {
  const response = await sendRefreshing(path, { method: "POST", body, signal, accept: "text/event-stream" });
  if (response.ok && response.body) return response;
  throw errorFrom(response, await response.json().catch(() => undefined));
}

/** A message fit to show the user for anything an API call threw. */
export function errorMessage(err: unknown, fallback = "Something went wrong. Please try again."): string {
  const userFacing = err instanceof ApiError && err.status < 500 && err.code !== "INVALID_RESPONSE";
  return userFacing ? err.message : fallback;
}
