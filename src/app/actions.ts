"use server";

import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { z } from "zod";
import { getDb } from "@/db";
import { liveAvailability } from "@/lib/catalog";
import { CheckoutError, checkoutSchema, requestOrderLink, startCheckout } from "@/lib/orders";
import { cartInputSchema, listShippingMethods, priceCart, type PricedCart } from "@/lib/pricing";
import { rateLimit } from "@/lib/ratelimit";

const SESSION_COOKIE = "jf_sid";

async function sessionId(): Promise<string> {
  const jar = await cookies();
  let sid = jar.get(SESSION_COOKIE)?.value;
  if (!sid || !/^[A-Za-z0-9_-]{22,}$/.test(sid)) {
    sid = randomBytes(24).toString("base64url");
    jar.set(SESSION_COOKIE, sid, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
  }
  return sid;
}

/** Live stock check when adding to the cart. */
export async function checkAvailability(variantId: string, wantQty: number): Promise<{ available: number; ok: boolean }> {
  const parsed = z.object({ variantId: z.string().uuid(), wantQty: z.number().int().min(1).max(99) }).safeParse({ variantId, wantQty });
  if (!parsed.success) return { available: 0, ok: false };
  const available = (await liveAvailability([variantId])).get(variantId) ?? 0;
  return { available, ok: available >= wantQty };
}

export type CartQuote = PricedCart & {
  availability: Record<string, number>;
  shippingOptions: { id: string; name: string; priceCents: number; estDays: string }[];
};

/** Authoritative prices and totals for the cart, straight from the database. */
export async function quoteCart(items: unknown, discountCode?: string, shippingMethodId?: string): Promise<CartQuote | { error: string }> {
  if (!(await rateLimit("quote", 60, 60))) return { error: "Too many requests. Please wait a moment and try again." };
  const parsed = cartInputSchema.safeParse(items);
  if (!parsed.success) return { error: "Your cart is empty or could not be read." };
  const code = typeof discountCode === "string" ? discountCode.slice(0, 40) : undefined;
  if (code && !(await rateLimit("coupon", 10, 60))) return { error: "Too many discount code attempts. Please wait a minute." };
  const db = await getDb();
  const shippingOptions = await listShippingMethods(db);
  const method = shippingOptions.find((m) => m.id === shippingMethodId) ?? shippingOptions[0];
  const priced = await priceCart(db, parsed.data, { discountCode: code, shippingMethodId: method?.id });
  const availability = Object.fromEntries(await liveAvailability(priced.lines.map((l) => l.variantId)));
  return { ...priced, availability, shippingOptions };
}

export type CheckoutResult = { ok: true; redirectUrl: string } | { ok: false; error?: string; fieldErrors?: Record<string, string> };

export async function submitCheckout(payload: unknown): Promise<CheckoutResult> {
  if (!(await rateLimit("checkout", 8, 60))) return { ok: false, error: "Too many attempts. Please wait a minute and try again." };
  const parsed = checkoutSchema.safeParse(payload);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "form");
      fieldErrors[key] ??= issue.message;
    }
    return { ok: false, fieldErrors, error: fieldErrors.items ? "Your cart could not be read. Please review it and try again." : undefined };
  }
  try {
    const { redirectUrl } = await startCheckout(parsed.data, await sessionId());
    return { ok: true, redirectUrl };
  } catch (e) {
    if (e instanceof CheckoutError) return { ok: false, error: e.message };
    console.error("checkout failed", e);
    return { ok: false, error: "Something went wrong on our side. You have not been charged. Please try again." };
  }
}

export async function submitOrderLookup(_prev: { sent: boolean; error?: string }, form: FormData): Promise<{ sent: boolean; error?: string }> {
  if (!(await rateLimit("order-lookup", 5, 300))) return { sent: false, error: "Too many attempts. Please try again in a few minutes." };
  const parsed = z
    .object({ email: z.string().trim().email().max(254), number: z.string().trim().min(4).max(20) })
    .safeParse({ email: form.get("email"), number: form.get("number") });
  if (!parsed.success) return { sent: false, error: "Enter the email address and order number from your confirmation." };
  await requestOrderLink(parsed.data.email, parsed.data.number);
  return { sent: true }; // same answer whether or not an order matched
}
