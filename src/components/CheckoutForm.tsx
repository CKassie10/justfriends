"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, useTransition } from "react";
import { quoteCart, submitCheckout, type CartQuote } from "@/app/actions";
import { PROVINCES } from "@/lib/config";
import { formatCents } from "@/lib/money";
import { useCart, useHydrated } from "@/store/cart";

type Errors = Record<string, string>;

export function CheckoutForm() {
  const hydrated = useHydrated();
  const items = useCart((s) => s.items);
  const remove = useCart((s) => s.remove);
  const [quote, setQuote] = useState<CartQuote | null>(null);
  const [quoteError, setQuoteError] = useState<string | null>(null);
  const [codeInput, setCodeInput] = useState("");
  const [code, setCode] = useState("");
  const [shippingId, setShippingId] = useState<string | undefined>();
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, startSubmit] = useTransition();

  const payload = useMemo(() => items.map((i) => ({ variantId: i.variantId, qty: i.qty })), [items]);

  // Totals always come from the server; the browser's cart only says what and how many.
  useEffect(() => {
    if (!hydrated || payload.length === 0) return;
    let stale = false;
    quoteCart(payload, code || undefined, shippingId).then((res) => {
      if (stale) return;
      if ("error" in res) {
        setQuoteError(res.error);
        return;
      }
      setQuoteError(null);
      setQuote(res);
      if (!shippingId && res.shippingMethod) setShippingId(res.shippingMethod.id);
    });
    return () => {
      stale = true;
    };
  }, [hydrated, payload, code, shippingId]);

  if (!hydrated) return <p className="mt-8 text-mute">Loading your cart…</p>;
  if (items.length === 0) {
    return (
      <div className="mt-8">
        <p className="text-lg">Your cart is empty.</p>
        <Link href="/products" className="btn-ink mt-6">
          Shop all
        </Link>
      </div>
    );
  }

  const shortLines = quote?.lines.filter((l) => (quote.availability[l.variantId] ?? 0) < l.qty) ?? [];
  const blocked = !quote || shortLines.length > 0 || quote.missing.length > 0;

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const get = (k: string) => String(f.get(k) ?? "");
    setErrors({});
    setFormError(null);
    startSubmit(async () => {
      const res = await submitCheckout({
        items: payload,
        email: get("email"),
        name: get("name"),
        phone: get("phone"),
        line1: get("line1"),
        line2: get("line2"),
        suburb: get("suburb"),
        city: get("city"),
        province: get("province"),
        postalCode: get("postalCode"),
        shippingMethodId: shippingId ?? "",
        discountCode: quote?.discount?.ok ? quote.discount.code : "",
      });
      if (res.ok) {
        window.location.assign(res.redirectUrl); // hosted payment page
        return;
      }
      setErrors(res.fieldErrors ?? {});
      setFormError(res.error ?? (res.fieldErrors ? "Please fix the highlighted fields." : null));
      const first = res.fieldErrors && Object.keys(res.fieldErrors)[0];
      if (first) document.getElementById(`f-${first}`)?.focus();
    });
  }

  // An error disappears as soon as the shopper edits that field.
  function clearError(name: string) {
    if (!errors[name]) return;
    const next = { ...errors };
    delete next[name];
    setErrors(next);
    if (Object.keys(next).length === 0) setFormError(null);
  }

  const field = (name: string, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}, optional = false) => (
    <div>
      <label htmlFor={`f-${name}`} className="label mb-1 block">
        {label}
        {optional && <span className="font-normal normal-case tracking-normal text-mute"> (optional)</span>}
      </label>
      <input id={`f-${name}`} name={name} className="field" required={!optional} aria-invalid={errors[name] ? true : undefined} aria-describedby={errors[name] ? `e-${name}` : undefined} onChange={() => clearError(name)} {...props} />
      {errors[name] && (
        <p id={`e-${name}`} className="mt-1 text-sm font-medium">
          <span aria-hidden="true">! </span>
          {errors[name]}
        </p>
      )}
    </div>
  );

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-10 pt-8 md:grid-cols-[3fr_2fr] md:gap-12">
      <div className="grid gap-10">
        <fieldset className="grid gap-4">
          <legend className="display mb-4 text-lg">Contact</legend>
          {field("email", "Email", { type: "email", autoComplete: "email", inputMode: "email" })}
          {field("name", "Full name", { autoComplete: "name" })}
          {field("phone", "Phone", { type: "tel", autoComplete: "tel", inputMode: "tel" })}
        </fieldset>

        <fieldset className="grid gap-4">
          <legend className="display mb-4 text-lg">Delivery address</legend>
          <p className="text-sm text-mute">We deliver within South Africa only.</p>
          {field("line1", "Street address", { autoComplete: "address-line1" })}
          {field("line2", "Unit, complex or building", { autoComplete: "address-line2" }, true)}
          <div className="grid gap-4 sm:grid-cols-2">
            {field("suburb", "Suburb", { autoComplete: "address-level3" })}
            {field("city", "City or town", { autoComplete: "address-level2" })}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="f-province" className="label mb-1 block">
                Province
              </label>
              <select id="f-province" name="province" className="field" required defaultValue="" autoComplete="address-level1" aria-invalid={errors.province ? true : undefined} onChange={() => clearError("province")}>
                <option value="" disabled>
                  Choose a province
                </option>
                {PROVINCES.map((p) => (
                  <option key={p}>{p}</option>
                ))}
              </select>
              {errors.province && (
                <p className="mt-1 text-sm font-medium">
                  <span aria-hidden="true">! </span>
                  {errors.province}
                </p>
              )}
            </div>
            {field("postalCode", "Postal code", { autoComplete: "postal-code", inputMode: "numeric", maxLength: 4 })}
          </div>
        </fieldset>

        <fieldset>
          <legend className="display mb-4 text-lg">Delivery</legend>
          <div className="grid gap-2">
            {quote?.shippingOptions.map((m) => (
              <label key={m.id} className="flex min-h-14 cursor-pointer items-center gap-3 border border-ink px-4 py-2 has-[:checked]:border-2">
                <input type="radio" name="shipping" checked={m.id === shippingId} onChange={() => setShippingId(m.id)} className="h-5 w-5 accent-ink" />
                <span className="flex-1">
                  <span className="block font-medium">{m.name}</span>
                  {m.estDays && <span className="block text-sm text-mute">{m.estDays}</span>}
                </span>
                <span>{m.priceCents === 0 ? "Free" : formatCents(m.priceCents)}</span>
              </label>
            ))}
            {quote && quote.shippingOptions.length === 0 && <p>No delivery options are available right now.</p>}
          </div>
        </fieldset>
      </div>

      <section aria-labelledby="summary" className="md:sticky md:top-52 md:self-start">
        <h2 id="summary" className="display mb-4 text-lg">
          Order summary
        </h2>
        {quoteError && <p className="mb-4 border-2 border-ink p-3 text-sm">{quoteError}</p>}
        {!quote && !quoteError && <p className="text-mute">Calculating totals…</p>}
        {quote && (
          <>
            <ul className="divide-y divide-line border-y border-line">
              {quote.lines.map((l) => {
                const avail = quote.availability[l.variantId] ?? 0;
                return (
                  <li key={l.variantId} className="flex gap-3 py-3">
                    {l.imageUrl && <img src={l.imageUrl} alt="" width={64} height={80} className="aspect-[4/5] w-16 shrink-0 object-cover" />}
                    <div className="min-w-0 flex-1 text-sm">
                      <p className="font-medium">{l.name}</p>
                      <p className="text-mute">
                        {l.variantLabel} · Qty {l.qty}
                      </p>
                      {avail < l.qty && (
                        <p className="mt-1 font-medium">
                          <span aria-hidden="true">! </span>
                          {avail <= 0 ? "Sold out." : `Only ${avail} left.`}{" "}
                          <button type="button" className="underline underline-offset-2" onClick={() => remove(l.variantId)}>
                            Remove
                          </button>
                        </p>
                      )}
                    </div>
                    <p className="text-sm">{formatCents(l.lineCents)}</p>
                  </li>
                );
              })}
            </ul>
            {quote.missing.length > 0 && <p className="mt-3 text-sm font-medium">! Some items in your cart are no longer sold. Remove them from your cart to continue.</p>}

            <div className="mt-4 flex gap-2">
              <label htmlFor="discount" className="sr-only">
                Discount code
              </label>
              <input id="discount" className="field" placeholder="Discount code" value={codeInput} maxLength={40} onChange={(e) => setCodeInput(e.target.value)} autoCapitalize="characters" />
              <button type="button" className="btn-secondary" onClick={() => setCode(codeInput.trim())}>
                Apply
              </button>
            </div>
            <p className="mt-1 min-h-5 text-sm" role="status" aria-live="polite">
              {quote.discount && (quote.discount.ok ? `Code ${quote.discount.code} applied.` : quote.discount.reason)}
            </p>

            <dl className="mt-3 grid gap-1 text-sm">
              <div className="flex justify-between">
                <dt>Subtotal</dt>
                <dd>{formatCents(quote.subtotalCents)}</dd>
              </div>
              {quote.discountCents > 0 && (
                <div className="flex justify-between">
                  <dt>Discount</dt>
                  <dd>−{formatCents(quote.discountCents)}</dd>
                </div>
              )}
              <div className="flex justify-between">
                <dt>Delivery</dt>
                <dd>{quote.shippingCents === 0 ? "Free" : formatCents(quote.shippingCents)}</dd>
              </div>
              <div className="mt-2 flex justify-between border-t border-ink pt-3 text-base font-semibold">
                <dt>Total</dt>
                <dd>{formatCents(quote.totalCents)}</dd>
              </div>
              <div className="flex justify-between text-mute">
                <dt>Includes VAT (15%)</dt>
                <dd>{formatCents(quote.taxCents)}</dd>
              </div>
            </dl>
          </>
        )}

        {formError && (
          <p className="mt-4 border-2 border-ink p-3 text-sm font-medium" role="alert">
            {formError}
          </p>
        )}
        <button className="btn-primary mt-6 w-full" disabled={submitting || blocked}>
          {submitting ? "Starting payment…" : "Continue to payment"}
        </button>
        <p className="mt-3 text-sm text-mute">
          You will pay on our payment partner&rsquo;s secure page. By continuing you agree to our{" "}
          <Link href="/terms" className="underline underline-offset-2">
            terms
          </Link>{" "}
          and{" "}
          <Link href="/returns" className="underline underline-offset-2">
            delivery and returns policy
          </Link>
          .
        </p>
      </section>
    </form>
  );
}
