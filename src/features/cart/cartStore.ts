import { useSyncExternalStore } from "react";

export interface CartItem {
  id: string;
  name: string;
  restaurant: string;
  price: string;
}

/* App-wide cart state. Immutable snapshots keep useSyncExternalStore cheap. */
let items: readonly CartItem[] = [];
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function setItems(next: readonly CartItem[]) {
  items = next;
  for (const listener of listeners) listener();
}

export function addToCart(item: CartItem) {
  if (!items.some((i) => i.id === item.id)) setItems([...items, item]);
}

export function removeFromCart(id: string) {
  setItems(items.filter((i) => i.id !== id));
}

export function useCartItems() {
  return useSyncExternalStore(subscribe, () => items);
}

export function useCartCount() {
  return useSyncExternalStore(subscribe, () => items.length);
}

export function useInCart(id: string) {
  return useSyncExternalStore(subscribe, () => items.some((i) => i.id === id));
}
