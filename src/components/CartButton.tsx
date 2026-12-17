"use client";

import { cartCount, useCart, useHydrated } from "@/store/cart";

export function CartButton() {
  const hydrated = useHydrated();
  const items = useCart((s) => s.items);
  const setOpen = useCart((s) => s.setOpen);
  const count = hydrated ? cartCount(items) : 0;

  return (
    <button type="button" className="relative flex h-11 w-11 items-center justify-center rounded-full bg-white shadow-[6px_6px_0_0_rgba(0,0,0,0.12)] transition-transform hover:scale-110" aria-label={`Cart, ${count} ${count === 1 ? "item" : "items"}`} onClick={() => setOpen(true)}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <path d="M5 8h14l-1 12H6L5 8Z" />
        <path d="M9 8V6a3 3 0 0 1 6 0v2" />
      </svg>
      {count > 0 && (
        <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-signal px-1.5 text-[10px] font-bold text-white" aria-hidden="true">
          {String(count).padStart(2, "0")}
        </span>
      )}
    </button>
  );
}
