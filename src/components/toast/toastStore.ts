import { useSyncExternalStore } from "react";

export type ToastKind = "success" | "error";

export interface Toast {
  id: number;
  kind: ToastKind;
  message: string;
}

/** Errors stay longer: they usually need reading. */
const DURATION_MS: Record<ToastKind, number> = { success: 4000, error: 6000 };
const MAX_VISIBLE = 3;

let toasts: readonly Toast[] = [];
let nextId = 1;
const listeners = new Set<() => void>();

function update(next: readonly Toast[]) {
  toasts = next;
  listeners.forEach((listener) => listener());
}

function show(kind: ToastKind, message: string) {
  const id = nextId++;
  // A repeated message replaces its earlier copy (and restarts its clock) rather than stacking.
  update([...toasts.filter((t) => t.message !== message), { id, kind, message }].slice(-MAX_VISIBLE));
  setTimeout(() => dismissToast(id), DURATION_MS[kind]);
  return id;
}

/** Shows a short message at the bottom of the screen. Call from anywhere, no hook needed. */
export const toast = {
  success: (message: string) => show("success", message),
  error: (message: string) => show("error", message),
};

export function dismissToast(id: number) {
  if (toasts.some((t) => t.id === id)) update(toasts.filter((t) => t.id !== id));
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export function useToasts() {
  return useSyncExternalStore(subscribe, () => toasts);
}
