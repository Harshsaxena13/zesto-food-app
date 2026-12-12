import { SOCKET_EVENTS, SocketTicketSchema } from "@zesto/shared";
import { useSyncExternalStore } from "react";
import { type Socket, io } from "socket.io-client";
import { apiFetch, refreshSession } from "../api/client";
import { API_URL } from "../config";

// One Socket.IO connection for the whole app, open only while something is being watched. It
// authenticates with the session cookie: when the server turns it away (no or expired access
// token), the session is refreshed and the connection retried, as apiFetch does for requests.
// The desktop app's cookies live outside its webview, so there it shows a ticket instead, fetched
// (through the app, with the cookies) for every connection attempt.

let socket: Socket | undefined;
/** Order id → how many components are watching it. */
const watched = new Map<string, number>();
/** How many components want every order's status changes (the desktop notifications). */
let watchingMine = 0;
const watchingAnything = () => watched.size > 0 || watchingMine > 0;

/** Socket.IO's `auth` option for the desktop app. Without a ticket the server says UNAUTHORIZED. */
const ticketAuth = (send: (data: object) => void) => {
  apiFetch("/auth/socket-ticket", SocketTicketSchema, { method: "POST" }).then(
    ({ ticket }) => send({ ticket }),
    () => send({}),
  );
};

export type LiveStatus = "connecting" | "live" | "offline";
let status: LiveStatus = "offline";
const listeners = new Set<() => void>();
const setStatus = (next: LiveStatus) => {
  status = next;
  listeners.forEach((listener) => listener());
};

function getSocket(): Socket {
  if (socket) return socket;
  const s = io(API_URL, { withCredentials: true, autoConnect: false, ...(__DESKTOP__ ? { auth: ticketAuth } : {}) });

  let recovering = false;
  const reauthenticate = async () => {
    if (recovering) return;
    recovering = true;
    setStatus("connecting");
    try {
      if ((await refreshSession()) && watchingAnything()) s.connect();
      else setStatus("offline");
    } finally {
      recovering = false;
    }
  };

  s.on("connect", () => {
    setStatus("live");
    // (Re)join after any reconnect.
    for (const orderId of watched.keys()) s.emit(SOCKET_EVENTS.subscribe, orderId);
    if (watchingMine > 0) s.emit(SOCKET_EVENTS.watchMine);
  });
  s.on("connect_error", (err) => {
    if (err.message === "UNAUTHORIZED") void reauthenticate(); // the client won't retry this one by itself
    else setStatus("connecting"); // network trouble: Socket.IO keeps retrying
  });
  s.on("disconnect", (reason) => {
    if (reason === "io server disconnect" && watchingAnything()) void reauthenticate(); // the access token expired
    else setStatus(watchingAnything() ? "connecting" : "offline");
  });

  socket = s;
  return s;
}

/**
 * Starts receiving one order's live updates. Returns the socket (to listen on) and a function that
 * stops; the connection closes when nothing is watched any more.
 */
export function watchOrder(orderId: string): { socket: Socket; stop: () => void } {
  const s = getSocket();
  watched.set(orderId, (watched.get(orderId) ?? 0) + 1);
  if (s.connected) s.emit(SOCKET_EVENTS.subscribe, orderId);
  else if (!s.active) {
    setStatus("connecting");
    s.connect(); // the connect handler subscribes
  }

  let stopped = false;
  const stop = () => {
    if (stopped) return;
    stopped = true;
    const left = (watched.get(orderId) ?? 1) - 1;
    if (left > 0) return void watched.set(orderId, left);
    watched.delete(orderId);
    if (s.connected) s.emit(SOCKET_EVENTS.unsubscribe, orderId);
    closeIfUnused(s);
  };
  return { socket: s, stop };
}

function closeIfUnused(s: Socket) {
  if (watchingAnything()) return;
  s.disconnect();
  setStatus("offline");
}

/**
 * Starts receiving order:status for every one of the signed-in customer's orders (the desktop app's
 * notifications). Returns the socket and a function that stops, as watchOrder does.
 */
export function watchMyOrders(): { socket: Socket; stop: () => void } {
  const s = getSocket();
  watchingMine += 1;
  if (s.connected) s.emit(SOCKET_EVENTS.watchMine);
  else if (!s.active) {
    setStatus("connecting");
    s.connect(); // the connect handler asks for them
  }

  let stopped = false;
  const stop = () => {
    if (stopped) return;
    stopped = true;
    watchingMine -= 1;
    // The server has no "stop watching mine": leaving the room happens with the disconnect, or
    // never matters (order pages filter events by order id).
    closeIfUnused(s);
  };
  return { socket: s, stop };
}

/** Whether live updates are flowing: for a "Live" badge. */
export function useLiveStatus(): LiveStatus {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    () => status,
  );
}
