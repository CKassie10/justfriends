"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { checkAvailability } from "@/app/actions";
import type { CatalogProduct } from "@/lib/catalog";
import { formatCents } from "@/lib/money";
import { useCart } from "@/store/cart";

export function ProductPurchase({ product }: { product: CatalogProduct }) {
  const colours = useMemo(() => [...new Set(product.variants.map((v) => v.colour))], [product]);
  const [colour, setColour] = useState(colours[0]);
  const [size, setSize] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const add = useCart((s) => s.add);
  const cartItems = useCart((s) => s.items);

  const forColour = product.variants.filter((v) => v.colour === colour);
  const variant = forColour.find((v) => v.size === size) ?? null;
  const gallery = [...product.images.filter((i) => i.colour === colour), ...product.images.filter((i) => i.colour === null)];
  const images = gallery.length ? gallery : product.images;
  const price = variant?.priceCents ?? product.priceCents;

  function addToCart() {
    if (!variant) {
      setMessage("Select a size first.");
      return;
    }
    setMessage(null);
    start(async () => {
      // Live stock check: the page itself may be up to a minute stale.
      const inCart = cartItems.find((i) => i.variantId === variant.id)?.qty ?? 0;
      const res = await checkAvailability(variant.id, inCart + 1);
      if (!res.ok) {
        setMessage(res.available <= 0 ? "Sorry, that size has just sold out." : `Only ${res.available} left, and ${inCart === 1 ? "it is" : "they are"} already in your cart.`);
        return;
      }
      add({
        variantId: variant.id,
        qty: 1,
        name: product.name,
        variantLabel: `${variant.colour} / ${variant.size}`,
        priceCents: variant.priceCents,
        imageUrl: images[0]?.url ?? null,
        slug: product.slug,
      });
    });
  }

  const button = (extra = "") => (
    <button type="button" className={`btn-primary w-full ${extra}`} onClick={addToCart} disabled={pending || product.soldOut}>
      {product.soldOut ? "Sold out" : pending ? "Adding…" : "Add to cart"}
    </button>
  );

  return (
    <div className="grid gap-8 pt-2 md:grid-cols-[3fr_2fr] md:gap-12">
      {/* Gallery: 60% */}
      <ul className={`grid gap-4 ${images.length > 1 ? "grid-cols-2" : "grid-cols-1"}`}>
        {images.map((img, i) => (
          <li key={img.url} className={images.length > 1 && images.length % 2 === 1 && i === 0 ? "col-span-2" : ""}>
            <img src={img.url} alt={img.alt} width={1000} height={1250} className="aspect-[4/5] w-full bg-line object-cover" loading={i === 0 ? "eager" : "lazy"} />
          </li>
        ))}
      </ul>

      {/* Details: 40%, stays in view while the gallery scrolls */}
      <div className="md:sticky md:top-52 md:self-start">
        <h1 className="display text-2xl md:text-3xl">{product.name}</h1>
        <p className="mt-3 text-lg">{formatCents(price)}</p>
        <p className="text-sm text-mute">VAT included. Delivery calculated at checkout.</p>

        {colours.length > 1 && (
          <fieldset className="mt-8">
            <legend className="label mb-2">
              Colour: <span className="font-normal normal-case tracking-normal">{colour}</span>
            </legend>
            <div className="flex flex-wrap gap-2">
              {colours.map((c) => (
                <label key={c} className={`flex min-h-11 cursor-pointer items-center border px-4 text-sm has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 ${c === colour ? "border-ink bg-ink text-paper" : "border-ink"}`}>
                  <input
                    type="radio"
                    name="colour"
                    value={c}
                    checked={c === colour}
                    onChange={() => {
                      setColour(c);
                      setMessage(null);
                    }}
                    className="sr-only"
                  />
                  {c}
                </label>
              ))}
            </div>
          </fieldset>
        )}

        <fieldset className="mt-6">
          <legend className="label mb-2 flex w-full items-center justify-between">
            <span>Size</span>
            <Link href="/size-guide" className="font-normal normal-case tracking-normal underline underline-offset-4">
              Size guide
            </Link>
          </legend>
          <div className="flex flex-wrap gap-2">
            {forColour.map((v) => {
              const out = v.available <= 0;
              return (
                <label
                  key={v.id}
                  className={`flex min-h-11 min-w-14 items-center justify-center border px-3 text-sm has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 ${
                    out ? "cursor-not-allowed border-line text-mute line-through" : v.size === size ? "cursor-pointer border-ink bg-ink text-paper" : "cursor-pointer border-ink"
                  }`}
                >
                  <input
                    type="radio"
                    name="size"
                    value={v.size}
                    checked={v.size === size}
                    disabled={out}
                    onChange={() => {
                      setSize(v.size);
                      setMessage(null);
                    }}
                    className="sr-only"
                  />
                  {v.size}
                  {out && <span className="sr-only"> (sold out)</span>}
                </label>
              );
            })}
          </div>
        </fieldset>

        <div className="mt-8 hidden md:block">{button()}</div>
        <p className="mt-3 min-h-6 text-sm font-medium" role="status" aria-live="polite">
          {message}
        </p>

        <div className="mt-6 border-t border-line pt-6">
          <h2 className="label mb-2">Details</h2>
          <p className="text-sm">{product.description}</p>
          <p className="mt-4 text-sm">
            <Link href="/returns" className="underline underline-offset-4">
              Delivery and returns
            </Link>
          </p>
        </div>
      </div>

      {/* Mobile: add-to-cart stays pinned to the bottom of the screen */}
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-paper p-3 md:hidden">{button()}</div>
      <div className="h-16 md:hidden" aria-hidden="true" />
    </div>
  );
}
