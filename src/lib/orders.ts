import { randomBytes, randomInt } from "node:crypto";
import { and, asc, eq, gt, gte, inArray, sql } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema as s } from "@/db";
import type { ShippingAddress } from "@/db/schema";
import { CURRENCY, PROVINCES, RESERVATION_TTL_MINUTES, appUrl } from "./config";
import { sendEmail } from "./email";
import { formatCents } from "./money";
import { getProvider, type PaymentEvent } from "./payments";
import { cartInputSchema, priceCart } from "./pricing";

export const checkoutSchema = z.object({
  items: cartInputSchema,
  email: z.string().trim().toLowerCase().email("Enter a valid email address.").max(254),
  name: z.string().trim().min(2, "Enter your full name.").max(120),
  phone: z
    .string()
    .trim()
    .regex(/^\+?[0-9 ]{9,15}$/, "Enter a valid phone number."),
  line1: z.string().trim().min(3, "Enter your street address.").max(160),
  line2: z.string().trim().max(160).optional().default(""),
  suburb: z.string().trim().min(2, "Enter your suburb.").max(80),
  city: z.string().trim().min(2, "Enter your city or town.").max(80),
  province: z.enum(PROVINCES, { message: "Choose a province." }),
  postalCode: z.string().trim().regex(/^[0-9]{4}$/, "Postal codes are 4 digits."),
  shippingMethodId: z.string().uuid("Choose a delivery option."),
  discountCode: z.string().trim().max(40).optional().default(""),
});
export type CheckoutInput = z.infer<typeof checkoutSchema>;

export class CheckoutError extends Error {}

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
function orderNumber(): string {
  let out = "";
  for (let i = 0; i < 8; i++) out += ALPHABET[randomInt(ALPHABET.length)];
  return `JF-${out}`;
}

/**
 * Reprices the cart from the database, reserves stock and creates a pending
 * order, then opens a payment at the provider. Returns where to send the shopper.
 */
export async function startCheckout(input: CheckoutInput, sessionId: string): Promise<{ redirectUrl: string }> {
  const db = await getDb();
  const provider = getProvider();
  const lookupToken = randomBytes(32).toString("base64url"); // 256-bit

  const order = await db.transaction(async (tx) => {
    // Lock the variants so two checkouts cannot both reserve the last unit.
    const ids = [...new Set(input.items.map((i) => i.variantId))].sort();
    const locked = await tx
      .select({ id: s.variants.id, stock: s.variants.stock })
      .from(s.variants)
      .where(inArray(s.variants.id, ids))
      .orderBy(asc(s.variants.id))
      .for("update");
    const stockOf = new Map(locked.map((v) => [v.id, v.stock]));

    const priced = await priceCart(tx, input.items, { discountCode: input.discountCode, shippingMethodId: input.shippingMethodId });
    if (priced.missing.length || !priced.lines.length) throw new CheckoutError("Some items in your cart are no longer available. Please review your cart.");
    if (priced.discount && !priced.discount.ok) throw new CheckoutError(priced.discount.reason);
    if (!priced.shippingMethod) throw new CheckoutError("Choose a delivery option.");

    const held = await tx
      .select({ variantId: s.reservations.variantId, qty: sql<number>`sum(${s.reservations.qty})::int` })
      .from(s.reservations)
      .where(and(inArray(s.reservations.variantId, ids), gt(s.reservations.expiresAt, new Date())))
      .groupBy(s.reservations.variantId);
    const heldOf = new Map(held.map((h) => [h.variantId, h.qty]));
    const short = priced.lines.filter((l) => (stockOf.get(l.variantId) ?? 0) - (heldOf.get(l.variantId) ?? 0) < l.qty);
    if (short.length) {
      throw new CheckoutError(`Not enough stock for: ${short.map((l) => `${l.name} (${l.variantLabel})`).join(", ")}. Please update your cart.`);
    }

    const address: ShippingAddress = {
      line1: input.line1,
      line2: input.line2 || undefined,
      suburb: input.suburb,
      city: input.city,
      province: input.province,
      postalCode: input.postalCode,
      country: "ZA",
    };
    const [created] = await tx
      .insert(s.orders)
      .values({
        number: orderNumber(),
        email: input.email,
        name: input.name,
        phone: input.phone,
        currency: CURRENCY,
        subtotalCents: priced.subtotalCents,
        discountCents: priced.discountCents,
        shippingCents: priced.shippingCents,
        taxCents: priced.taxCents,
        totalCents: priced.totalCents,
        discountId: priced.discount?.ok ? priced.discount.id : null,
        discountCode: priced.discount?.ok ? priced.discount.code : null,
        shippingMethodId: priced.shippingMethod.id,
        shippingMethodName: priced.shippingMethod.name,
        shippingAddress: address,
        provider: provider.name,
        lookupToken,
      })
      .returning();

    await tx.insert(s.orderItems).values(
      priced.lines.map((l) => ({
        orderId: created.id,
        variantId: l.variantId,
        qty: l.qty,
        unitPriceCents: l.unitPriceCents,
        name: l.name,
        variantLabel: l.variantLabel,
        sku: l.sku,
      })),
    );
    const expiresAt = new Date(Date.now() + RESERVATION_TTL_MINUTES * 60_000);
    await tx.insert(s.reservations).values(
      priced.lines.map((l) => ({ variantId: l.variantId, orderId: created.id, qty: l.qty, sessionId, expiresAt })),
    );
    await tx.insert(s.customers).values({ email: input.email, name: input.name }).onConflictDoNothing();
    return created;
  });

  try {
    const { ref, redirectUrl } = await provider.createCheckout({
      orderId: order.id,
      orderNumber: order.number,
      amountCents: order.totalCents,
      currency: order.currency,
      email: order.email,
      returnUrl: `${appUrl()}/order/${lookupToken}`,
      cancelUrl: `${appUrl()}/checkout?cancelled=1`,
    });
    await db.update(s.orders).set({ providerRef: ref }).where(eq(s.orders.id, order.id));
    return { redirectUrl };
  } catch (e) {
    // Could not open a payment: release the stock straight away.
    await db.transaction(async (tx) => {
      await tx.delete(s.reservations).where(eq(s.reservations.orderId, order.id));
      await tx.update(s.orders).set({ status: "cancelled", note: "Payment could not be started." }).where(eq(s.orders.id, order.id));
    });
    console.error("createCheckout failed", e);
    throw new CheckoutError("We could not start the payment. You have not been charged. Please try again.");
  }
}

export type EventOutcome = "processed" | "duplicate" | "ignored";

/**
 * Applies a verified provider event. Safe to call repeatedly: the event ID is
 * inserted under a unique constraint and a repeat is a no-op.
 */
export async function applyPaymentEvent(providerName: string, event: PaymentEvent): Promise<EventOutcome> {
  const db = await getDb();
  const provider = getProvider(providerName);

  // Never trust the event alone: ask the provider for the payment's real state.
  const actual = await provider.getPayment(event.ref);
  if (!actual) throw new Error(`Provider has no payment ${event.ref}`);

  let paidOrder: { number: string; email: string; name: string; lookupToken: string; totalCents: number } | null = null;

  const outcome = await db.transaction(async (tx): Promise<EventOutcome> => {
    const fresh = await tx
      .insert(s.webhookEvents)
      .values({ eventId: `${providerName}:${event.eventId}`, provider: providerName })
      .onConflictDoNothing()
      .returning();
    if (!fresh.length) return "duplicate";

    const [order] = await tx.select().from(s.orders).where(eq(s.orders.providerRef, event.ref)).for("update");
    if (!order) throw new Error(`No order for payment ${event.ref}`);
    if (order.status !== "pending") return "ignored";

    if (event.type === "payment.cancelled") {
      if (actual.status !== "cancelled") return "ignored";
      await tx.delete(s.reservations).where(eq(s.reservations.orderId, order.id));
      await tx.update(s.orders).set({ status: "cancelled" }).where(eq(s.orders.id, order.id));
      return "processed";
    }

    if (actual.status !== "paid") return "ignored";
    // Amount and currency must match what we asked for, on both the event and the provider's record.
    const amountOk =
      actual.amountCents === order.totalCents &&
      event.amountCents === order.totalCents &&
      actual.currency === order.currency &&
      event.currency === order.currency;
    if (!amountOk) {
      await tx
        .update(s.orders)
        .set({ needsReview: true, note: `Payment amount mismatch: expected ${order.totalCents} ${order.currency}, provider reports ${actual.amountCents} ${actual.currency}.` })
        .where(eq(s.orders.id, order.id));
      return "processed";
    }

    // Commit the reservation: atomic decrement that can never take stock below zero.
    const items = await tx.select().from(s.orderItems).where(eq(s.orderItems.orderId, order.id));
    const failed: string[] = [];
    for (const it of items) {
      const done = await tx
        .update(s.variants)
        .set({ stock: sql`${s.variants.stock} - ${it.qty}` })
        .where(and(eq(s.variants.id, it.variantId), gte(s.variants.stock, it.qty)))
        .returning({ id: s.variants.id });
      if (!done.length) failed.push(it.sku);
    }
    await tx.delete(s.reservations).where(eq(s.reservations.orderId, order.id));
    if (order.discountId) {
      await tx.update(s.discounts).set({ usedCount: sql`${s.discounts.usedCount} + 1` }).where(eq(s.discounts.id, order.discountId));
    }
    await tx
      .update(s.orders)
      .set({
        status: "paid",
        paidAt: new Date(),
        // Paid after the reservation expired and the stock was sold elsewhere: a person must refund or restock.
        needsReview: failed.length > 0,
        note: failed.length ? `Paid, but stock was short for: ${failed.join(", ")}.` : null,
      })
      .where(eq(s.orders.id, order.id));
    paidOrder = { number: order.number, email: order.email, name: order.name, lookupToken: order.lookupToken, totalCents: order.totalCents };
    return "processed";
  });

  const paid = paidOrder as { number: string; email: string; name: string; lookupToken: string; totalCents: number } | null;
  if (paid) {
    await sendEmail({
      to: paid.email,
      subject: `Just Friends order ${paid.number} confirmed`,
      text: `Hi ${paid.name},\n\nThanks for your order. We have received your payment of ${formatCents(paid.totalCents)}.\n\nView your order any time:\n${appUrl()}/order/${paid.lookupToken}\n\nJust Friends`,
    });
  }
  return outcome;
}

export async function getOrderByToken(token: string) {
  if (!/^[A-Za-z0-9_-]{43}$/.test(token)) return null;
  const db = await getDb();
  const [order] = await db.select().from(s.orders).where(eq(s.orders.lookupToken, token));
  if (!order) return null;
  const items = await db.select().from(s.orderItems).where(eq(s.orderItems.orderId, order.id));
  return { order, items };
}

/** Emails the tokenised order link if the email and order number match. Never reveals whether they did. */
export async function requestOrderLink(email: string, number: string): Promise<void> {
  const db = await getDb();
  const [order] = await db
    .select({ lookupToken: s.orders.lookupToken, number: s.orders.number, email: s.orders.email })
    .from(s.orders)
    .where(and(eq(s.orders.email, email.trim().toLowerCase()), eq(s.orders.number, number.trim().toUpperCase())));
  if (!order) return;
  await sendEmail({
    to: order.email,
    subject: `Your Just Friends order ${order.number}`,
    text: `Here is the link to your order:\n${appUrl()}/order/${order.lookupToken}\n\nIf you did not ask for this, you can ignore this email.`,
  });
}
