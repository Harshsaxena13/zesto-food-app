import {
  type Cart,
  type CartLine,
  CartLineSchema,
  type CartRestaurant,
  CartRestaurantSchema,
  MAX_CART_LINES,
  MAX_ITEM_QTY,
  type MenuItem,
} from "@zesto/shared";
import { z } from "zod";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { toast } from "../../components/toast/toastStore";

/** A dish as an Add button knows it: a cart line without the quantity. */
export type CartDish = Omit<CartLine, "qty">;

/** The cart's view of a menu dish (or a search / trending result, which extends one). */
export const toCartDish = ({ id, name, price, isVeg, image, isAvailable }: MenuItem): CartDish => ({
  menuItemId: id,
  name,
  price,
  isVeg,
  ...(image ? { image } : {}),
  isAvailable,
});

interface CartState {
  /** Every dish in a cart comes from this one restaurant. */
  restaurant: CartRestaurant | null;
  items: CartLine[];
  /** Ms since epoch of the last change (or of the server copy adopted); 0 if never. */
  updatedAt: number;
  /** Dishes from a different restaurant, waiting on the "Replace cart?" dialog. Not persisted. */
  pendingAdd: { restaurant: CartRestaurant; lines: DishQty[] } | null;
}

interface CartActions {
  /**
   * Adds dishes (quantities add up, to the per-dish limit). If the cart holds another restaurant's
   * dishes, nothing changes yet: they wait in pendingAdd for the "Replace cart?" dialog.
   */
  add: (restaurant: CartRestaurant, lines: DishQty[]) => AddResult;
  /** Sets a dish's quantity; 0 removes it. */
  setQty: (menuItemId: string, qty: number) => void;
  clear: () => void;
  /** "Replace cart?" → yes: start a new cart with the pending dishes. */
  confirmReplace: () => void;
  cancelReplace: () => void;
  /** Takes the server's copy as is: its prices, availability and timestamp. */
  adopt: (cart: Cart) => void;
}

const STORAGE_KEY = "zesto:cart";

export interface DishQty {
  dish: CartDish;
  qty: number;
}
type AddResult = "added" | "needs-replace" | "full";

/** `items` with `lines` added: quantities of a dish already there add up, capped per dish. */
function merge(items: CartLine[], lines: DishQty[]): CartLine[] {
  const next = [...items];
  for (const { dish, qty } of lines) {
    const at = next.findIndex((i) => i.menuItemId === dish.menuItemId);
    if (at === -1) next.push({ ...dish, qty: Math.min(qty, MAX_ITEM_QTY) });
    else next[at] = { ...next[at]!, qty: Math.min(next[at]!.qty + qty, MAX_ITEM_QTY) };
  }
  return next;
}

// What localStorage holds; anything else found there (old versions, hand edits) is ignored.
const PersistedSchema = z.object({
  restaurant: CartRestaurantSchema.nullable(),
  items: z.array(CartLineSchema).max(MAX_CART_LINES),
  updatedAt: z.number(),
});

export const useCartStore = create<CartState & CartActions>()(
  persist(
    (set, get) => ({
      restaurant: null,
      items: [],
      updatedAt: 0,
      pendingAdd: null,

      add: (restaurant, lines) => {
        const { items, restaurant: current } = get();
        if (items.length > 0 && current && current.slug !== restaurant.slug) {
          set({ pendingAdd: { restaurant, lines } });
          return "needs-replace";
        }
        const next = merge(items, lines);
        if (next.length > MAX_CART_LINES) return "full";
        set({ restaurant, items: next, updatedAt: Date.now() });
        return "added";
      },

      setQty: (menuItemId, qty) => {
        const items = get().items.flatMap((i) =>
          i.menuItemId !== menuItemId ? [i] : qty > 0 ? [{ ...i, qty: Math.min(qty, MAX_ITEM_QTY) }] : [],
        );
        set({ items, restaurant: items.length > 0 ? get().restaurant : null, updatedAt: Date.now() });
      },

      clear: () => set({ restaurant: null, items: [], pendingAdd: null, updatedAt: Date.now() }),

      confirmReplace: () => {
        const pending = get().pendingAdd;
        if (!pending) return;
        const items = merge([], pending.lines).slice(0, MAX_CART_LINES);
        set({ restaurant: pending.restaurant, items, pendingAdd: null, updatedAt: Date.now() });
      },

      cancelReplace: () => {
        if (get().pendingAdd) set({ pendingAdd: null });
      },

      adopt: (cart) =>
        set({
          restaurant: cart.restaurant,
          items: cart.items,
          updatedAt: cart.updatedAt ? Date.parse(cart.updatedAt) : 0,
        }),
    }),
    {
      name: STORAGE_KEY,
      storage: createJSONStorage(() => localStorage),
      partialize: ({ restaurant, items, updatedAt }) => ({ restaurant, items, updatedAt }),
      merge: (persisted, current) => {
        const saved = PersistedSchema.safeParse(persisted);
        return saved.success ? { ...current, ...saved.data } : current;
      },
    },
  ),
);

// Another tab changed the cart: load its copy.
window.addEventListener("storage", (event) => {
  if (event.key === STORAGE_KEY) void useCartStore.persist.rehydrate();
});

/** Adds dishes, telling the user if the cart is full. Dishes from another restaurant open "Replace cart?". */
export function addManyToCart(restaurant: CartRestaurant, lines: DishQty[]): AddResult {
  const result = useCartStore.getState().add(restaurant, lines);
  if (result === "full") toast.error(`Your cart can hold ${MAX_CART_LINES} different dishes at most.`);
  return result;
}

/** Adds one of a dish. */
export const addToCart = (restaurant: CartRestaurant, dish: CartDish) => addManyToCart(restaurant, [{ dish, qty: 1 }]);

const countOf = (items: CartLine[]) => items.reduce((n, i) => n + i.qty, 0);
/** Sold-out dishes don't count towards what you'll pay. */
const subtotalOf = (items: CartLine[]) => items.reduce((sum, i) => (i.isAvailable ? sum + i.price * i.qty : sum), 0);

/** Number of units in the cart (2 × Naan counts 2). */
export const useCartCount = () => useCartStore((s) => countOf(s.items));
/** Paise. */
export const useCartSubtotal = () => useCartStore((s) => subtotalOf(s.items));
export const useLineQty = (menuItemId: string) =>
  useCartStore((s) => s.items.find((i) => i.menuItemId === menuItemId)?.qty ?? 0);
