"use client";

import { useEffect, useState } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";

// The cart lives in the browser and is untrusted. Names and prices here are
// display snapshots only; the server reprices everything at checkout.
export type CartItem = {
  variantId: string;
  qty: number;
  name: string;
  variantLabel: string;
  priceCents: number;
  imageUrl: string | null;
  slug: string;
};

export const MAX_QTY = 10;

type CartState = {
  items: CartItem[];
  open: boolean;
  setOpen: (open: boolean) => void;
  add: (item: CartItem) => void;
  setQty: (variantId: string, qty: number) => void;
  remove: (variantId: string) => void;
  clear: () => void;
};

export const useCart = create<CartState>()(
  persist(
    (set) => ({
      items: [],
      open: false,
      setOpen: (open) => set({ open }),
      add: (item) =>
        set((st) => {
          const existing = st.items.find((i) => i.variantId === item.variantId);
          const items = existing
            ? st.items.map((i) => (i.variantId === item.variantId ? { ...i, ...item, qty: Math.min(MAX_QTY, i.qty + item.qty) } : i))
            : [...st.items, { ...item, qty: Math.min(MAX_QTY, item.qty) }];
          return { items, open: true };
        }),
      setQty: (variantId, qty) =>
        set((st) => ({
          items: qty <= 0 ? st.items.filter((i) => i.variantId !== variantId) : st.items.map((i) => (i.variantId === variantId ? { ...i, qty: Math.min(MAX_QTY, qty) } : i)),
        })),
      remove: (variantId) => set((st) => ({ items: st.items.filter((i) => i.variantId !== variantId) })),
      clear: () => set({ items: [] }),
    }),
    { name: "jf-cart-v1", partialize: (st) => ({ items: st.items }) },
  ),
);

/** True once the browser has loaded the saved cart, to avoid a server/client mismatch. */
export function useHydrated(): boolean {
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => setHydrated(true), []);
  return hydrated;
}

export const cartCount = (items: CartItem[]) => items.reduce((a, i) => a + i.qty, 0);
export const cartSubtotal = (items: CartItem[]) => items.reduce((a, i) => a + i.qty * i.priceCents, 0);
