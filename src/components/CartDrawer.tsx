"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { formatCents } from "@/lib/money";
import { MAX_QTY, cartSubtotal, useCart, useHydrated } from "@/store/cart";

export function CartDrawer() {
  const hydrated = useHydrated();
  const { items, open, setOpen, setQty, remove } = useCart();
  const dialog = useRef<HTMLDialogElement>(null);
  const pathname = usePathname();

  // <dialog> gives us the focus trap, Escape to close and inert background for free.
  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  useEffect(() => {
    setOpen(false);
  }, [pathname, setOpen]);

  const list = hydrated ? items : [];

  return (
    <dialog
      ref={dialog}
      aria-labelledby="cart-title"
      onClose={() => setOpen(false)}
      onClick={(e) => e.target === dialog.current && setOpen(false)}
      className="fixed inset-y-0 left-auto right-0 m-0 h-dvh max-h-none w-full max-w-md bg-paper p-0 text-ink backdrop:bg-ink/50"
    >
      <div className="flex h-full flex-col">
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-line px-4">
          <h2 id="cart-title" className="display text-lg">
            Your cart
          </h2>
          <button type="button" className="flex h-11 w-11 items-center justify-center" aria-label="Close cart" onClick={() => setOpen(false)}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M5 5l14 14M19 5 5 19" />
            </svg>
          </button>
        </div>

        {list.length === 0 ? (
          <div className="flex flex-1 flex-col items-start gap-4 p-4">
            <p className="text-mute">Your cart is empty.</p>
            <Link href="/products" className="btn-ink">
              Shop all
            </Link>
          </div>
        ) : (
          <>
            <ul className="flex-1 divide-y divide-line overflow-y-auto px-4">
              {list.map((i) => (
                <li key={i.variantId} className="flex gap-4 py-4">
                  <Link href={`/products/${i.slug}`} className="block w-20 shrink-0" tabIndex={-1} aria-hidden="true">
                    {i.imageUrl && <img src={i.imageUrl} alt="" width={80} height={100} className="aspect-[4/5] w-full object-cover" />}
                  </Link>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <Link href={`/products/${i.slug}`} className="font-medium hover:underline">
                      {i.name}
                    </Link>
                    <p className="text-sm text-mute">{i.variantLabel}</p>
                    <div className="mt-auto flex items-center justify-between pt-2">
                      <div className="flex items-center border border-ink">
                        <button type="button" className="h-11 w-11" aria-label={`Decrease quantity of ${i.name}`} onClick={() => setQty(i.variantId, i.qty - 1)}>
                          −
                        </button>
                        <span className="w-8 text-center text-sm" aria-live="polite" aria-label={`Quantity ${i.qty}`}>
                          {i.qty}
                        </span>
                        <button type="button" className="h-11 w-11 disabled:text-line" aria-label={`Increase quantity of ${i.name}`} disabled={i.qty >= MAX_QTY} onClick={() => setQty(i.variantId, i.qty + 1)}>
                          +
                        </button>
                      </div>
                      <p className="text-sm font-medium">{formatCents(i.priceCents * i.qty)}</p>
                    </div>
                    <button type="button" className="mt-1 min-h-11 self-start text-sm text-mute underline underline-offset-2" onClick={() => remove(i.variantId)}>
                      Remove<span className="sr-only"> {i.name}</span>
                    </button>
                  </div>
                </li>
              ))}
            </ul>
            <div className="shrink-0 border-t border-line p-4">
              <div className="flex justify-between font-medium">
                <span>Subtotal</span>
                <span>{formatCents(cartSubtotal(list))}</span>
              </div>
              <p className="mt-1 text-sm text-mute">Prices include VAT. Delivery is calculated at checkout.</p>
              <Link href="/checkout" className="btn-primary mt-4 w-full">
                Checkout
              </Link>
            </div>
          </>
        )}
      </div>
    </dialog>
  );
}
