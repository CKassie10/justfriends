"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useCart } from "@/store/cart";

/** Empties the cart once the order is confirmed paid. */
export function ClearCart() {
  const clear = useCart((s) => s.clear);
  useEffect(() => {
    // Wait for the saved cart to load, otherwise it would be restored after clearing.
    if (useCart.persist.hasHydrated()) clear();
    else return useCart.persist.onFinishHydration(() => clear());
  }, [clear]);
  return null;
}

/** While payment confirmation is pending, re-check every few seconds. */
export function RefreshWhilePending() {
  const router = useRouter();
  useEffect(() => {
    let n = 0;
    const t = setInterval(() => {
      if (++n > 40) clearInterval(t);
      else router.refresh();
    }, 3000);
    return () => clearInterval(t);
  }, [router]);
  return null;
}
