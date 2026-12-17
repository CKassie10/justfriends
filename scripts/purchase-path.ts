// End-to-end check of the purchase path against a throwaway embedded database:
//   npm run test:e2e
// Covers server-side repricing, reservations, the signed webhook, idempotency,
// amount matching and overselling.
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

process.env.PGLITE_DIR = mkdtempSync(path.join(tmpdir(), "jf-test-"));
delete process.env.DATABASE_URL;
process.env.PAYMENT_PROVIDER = "mock";

async function main() {
  const { eq } = await import("drizzle-orm");
  const { getDb, schema: s } = await import("../src/db");
  const orders = await import("../src/lib/orders");
  const { applyPaymentEvent, CheckoutError, getOrderByToken, checkoutSchema } = orders;
  // Go through the same validation the checkout form does.
  const startCheckout = async (input: unknown, session: string) => orders.startCheckout(checkoutSchema.parse(input), session);
  const { getProvider } = await import("../src/lib/payments");
  const { MOCK_SIGNATURE_HEADER } = await import("../src/lib/payments/mock");
  const { sign, webhookSecret } = await import("../src/lib/payments/signature");
  const { priceCart } = await import("../src/lib/pricing");
  const { vatIncluded } = await import("../src/lib/money");

  const db = await getDb();
  const provider = getProvider();
  let passed = 0;
  const ok = (name: string) => console.log(`  ok  ${++passed}. ${name}`);

  const [product] = await db.select().from(s.products).where(eq(s.products.slug, "gusheshe-tee"));
  const variants = await db.select().from(s.variants).where(eq(s.variants.productId, product.id));
  const v = variants[0];
  const [ship] = await db.select().from(s.shippingMethods);
  const stockOf = async (id: string) => (await db.select().from(s.variants).where(eq(s.variants.id, id)))[0].stock;

  const base = {
    email: "Shopper@Example.com",
    name: "Test Shopper",
    phone: "082 000 0000",
    line1: "1 Test Street",
    line2: "",
    suburb: "Morningside",
    city: "Durban",
    province: "KwaZulu-Natal" as const,
    postalCode: "4001",
    shippingMethodId: ship.id,
    discountCode: "",
  };
  const tokenOf = (url: string) => url.split("/mock-pay/")[1];
  const orderFor = async (ref: string) => (await db.select().from(s.orders).where(eq(s.orders.providerRef, ref)))[0];

  /** What the provider does: record the outcome, then deliver a signed webhook. */
  async function deliver(ref: string, over: Partial<{ amountCents: number; eventId: string; signature: string }> = {}) {
    const [p] = await db.update(s.mockPayments).set({ status: "paid" }).where(eq(s.mockPayments.ref, ref)).returning();
    const body = JSON.stringify({ eventId: over.eventId ?? `evt_${ref.slice(-12)}`, type: "payment.paid", ref, amountCents: over.amountCents ?? p.amountCents, currency: p.currency });
    const headers = new Headers({ [MOCK_SIGNATURE_HEADER]: over.signature ?? sign(body, webhookSecret()) });
    const event = await provider.verifyWebhook(body, headers);
    return event ? applyPaymentEvent(provider.name, event) : "rejected";
  }

  // 1. Totals come from the database, VAT is 15/115 of the total.
  const priced = await priceCart(db, [{ variantId: v.id, qty: 2 }], { shippingMethodId: ship.id, discountCode: "friends10" });
  assert.equal(priced.subtotalCents, product.basePriceCents * 2);
  assert.equal(priced.discountCents, Math.floor(priced.subtotalCents * 0.1));
  assert.equal(priced.totalCents, priced.subtotalCents - priced.discountCents + ship.priceCents);
  assert.equal(priced.taxCents, vatIncluded(priced.totalCents));
  assert.equal(vatIncluded(11500), 1500);
  ok("cart is priced from the database; discount, delivery and VAT add up");

  // 2. Checkout creates a pending order and reserves, but does not yet decrement, stock.
  const before = await stockOf(v.id);
  const first = await startCheckout({ ...base, items: [{ variantId: v.id, qty: 2 }] }, "session-a");
  const ref1 = tokenOf(first.redirectUrl);
  let order1 = await orderFor(ref1);
  assert.equal(order1.status, "pending");
  assert.equal(order1.email, "shopper@example.com");
  assert.equal(await stockOf(v.id), before);
  assert.equal((await db.select().from(s.reservations).where(eq(s.reservations.orderId, order1.id))).length, 1);
  ok("checkout creates a pending order and holds stock with a reservation");

  // 3. Reserved stock is not available to another shopper.
  await assert.rejects(startCheckout({ ...base, items: [{ variantId: v.id, qty: before - 1 }] }, "session-b"), CheckoutError);
  ok("another checkout cannot take stock that is reserved");

  // 4. A forged or tampered webhook is rejected and changes nothing.
  assert.equal(await deliver(ref1, { signature: "t=1,v1=deadbeef" }), "rejected");
  assert.equal(await deliver(ref1, { signature: sign("{}", webhookSecret()) }), "rejected");
  assert.equal(await deliver(ref1, { signature: sign(JSON.stringify({}), "wrong-secret-wrong-secret") }), "rejected");
  assert.equal((await orderFor(ref1)).status, "pending");
  ok("webhooks with a bad signature are rejected");

  // 5. A genuine webhook marks the order paid and commits the stock exactly once.
  assert.equal(await deliver(ref1), "processed");
  order1 = await orderFor(ref1);
  assert.equal(order1.status, "paid");
  assert.equal(order1.needsReview, false);
  assert.equal(await stockOf(v.id), before - 2);
  assert.equal((await db.select().from(s.reservations).where(eq(s.reservations.orderId, order1.id))).length, 0);
  ok("a verified webhook marks the order paid and decrements stock");

  // 6. Re-delivery of the same event is a no-op.
  assert.equal(await deliver(ref1), "duplicate");
  assert.equal(await deliver(ref1, { eventId: "evt_a_different_one" }), "ignored");
  assert.equal(await stockOf(v.id), before - 2);
  ok("a repeated webhook does not decrement stock again");

  // 7. An event whose amount does not match the order never marks it paid.
  const second = await startCheckout({ ...base, items: [{ variantId: variants[1].id, qty: 1 }] }, "session-c");
  const ref2 = tokenOf(second.redirectUrl);
  await db.update(s.mockPayments).set({ amountCents: 100 }).where(eq(s.mockPayments.ref, ref2));
  assert.equal(await deliver(ref2, { amountCents: 100 }), "processed");
  const order2 = await orderFor(ref2);
  assert.equal(order2.status, "pending");
  assert.equal(order2.needsReview, true);
  assert.equal(await stockOf(variants[1].id), variants[1].stock);
  ok("an underpaid payment is flagged for review, not fulfilled");

  // 8. Stock can never go below zero.
  await assert.rejects(db.update(s.variants).set({ stock: -1 }).where(eq(s.variants.id, v.id)));
  await assert.rejects(startCheckout({ ...base, items: [{ variantId: v.id, qty: before - 1 }] }, "session-d"), CheckoutError);
  ok("stock cannot be oversold or go negative");

  // 9. Discount use is counted, and bad codes stop checkout.
  const third = await startCheckout({ ...base, discountCode: "FRIENDS10", items: [{ variantId: variants[2].id, qty: 1 }] }, "session-e");
  assert.equal(await deliver(tokenOf(third.redirectUrl)), "processed");
  assert.equal((await db.select().from(s.discounts).where(eq(s.discounts.code, "FRIENDS10")))[0].usedCount, 1);
  await assert.rejects(startCheckout({ ...base, discountCode: "NOPE", items: [{ variantId: variants[2].id, qty: 1 }] }, "session-f"), CheckoutError);
  ok("discount codes are validated and their use is counted");

  // 10. The order page token must be the full 256-bit token.
  assert.ok(await getOrderByToken(order1.lookupToken));
  assert.equal(await getOrderByToken(order1.lookupToken.slice(0, 20)), null);
  assert.equal(await getOrderByToken("x".repeat(43)), null);
  ok("orders can only be opened with their full private token");

  // 11. Draft products cannot be bought.
  const [draft] = await db.select().from(s.products).where(eq(s.products.status, "draft"));
  if (draft) {
    const [dv] = await db.select().from(s.variants).where(eq(s.variants.productId, draft.id));
    await assert.rejects(startCheckout({ ...base, items: [{ variantId: dv.id, qty: 1 }] }, "session-g"), CheckoutError);
    ok("draft products cannot be bought");
  }

  console.log(`\nAll ${passed} checks passed.`);
  process.exit(0);
}

main().catch((e) => {
  console.error("\nFAILED:", e);
  process.exit(1);
});
