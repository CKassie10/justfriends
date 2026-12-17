import { and, asc, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema as s, type Db, type Tx } from "@/db";
import { MAX_CART_LINES, MAX_QTY_PER_LINE } from "./config";
import { vatIncluded } from "./money";

// The browser's cart is untrusted. It sends only variant IDs and quantities;
// every price, name and total below comes from the database.

export const cartInputSchema = z
  .array(z.object({ variantId: z.string().uuid(), qty: z.number().int().min(1).max(MAX_QTY_PER_LINE) }))
  .min(1)
  .max(MAX_CART_LINES);
export type CartInput = z.infer<typeof cartInputSchema>;

export type PricedLine = {
  variantId: string;
  qty: number;
  unitPriceCents: number;
  lineCents: number;
  name: string;
  variantLabel: string;
  sku: string;
  slug: string;
  imageUrl: string | null;
};

export type DiscountResult =
  | { ok: true; id: string; code: string; cents: number }
  | { ok: false; code: string; reason: string };

export type PricedCart = {
  lines: PricedLine[];
  missing: string[]; // variant IDs that no longer exist or are not on sale
  subtotalCents: number;
  discount: DiscountResult | null;
  discountCents: number;
  shippingCents: number;
  shippingMethod: { id: string; name: string; estDays: string } | null;
  totalCents: number;
  taxCents: number;
};

/** Merges duplicate lines for the same variant. */
function normalise(items: CartInput): CartInput {
  const m = new Map<string, number>();
  for (const i of items) m.set(i.variantId, Math.min(MAX_QTY_PER_LINE, (m.get(i.variantId) ?? 0) + i.qty));
  return [...m].map(([variantId, qty]) => ({ variantId, qty }));
}

export async function evaluateDiscount(db: Db | Tx, rawCode: string, subtotalCents: number): Promise<DiscountResult> {
  const code = rawCode.trim().toUpperCase();
  const [d] = await db.select().from(s.discounts).where(eq(s.discounts.code, code));
  const now = new Date();
  const fail = (reason: string): DiscountResult => ({ ok: false, code, reason });
  if (!d) return fail("That code is not valid.");
  if (d.startsAt && d.startsAt > now) return fail("That code is not active yet.");
  if (d.endsAt && d.endsAt < now) return fail("That code has expired.");
  if (d.maxUses != null && d.usedCount >= d.maxUses) return fail("That code has been fully used.");
  if (d.minSubtotalCents != null && subtotalCents < d.minSubtotalCents) return fail("Your cart is below the minimum for that code.");
  const cents = d.type === "percent" ? Math.floor((subtotalCents * d.value) / 100) : Math.min(d.value, subtotalCents);
  return { ok: true, id: d.id, code, cents };
}

export async function listShippingMethods(db?: Db | Tx) {
  const conn = db ?? (await getDb());
  return conn
    .select({ id: s.shippingMethods.id, name: s.shippingMethods.name, priceCents: s.shippingMethods.priceCents, estDays: s.shippingMethods.estDays })
    .from(s.shippingMethods)
    .where(eq(s.shippingMethods.active, true))
    .orderBy(asc(s.shippingMethods.position), asc(s.shippingMethods.priceCents));
}

export async function priceCart(
  db: Db | Tx,
  rawItems: CartInput,
  opts: { discountCode?: string; shippingMethodId?: string } = {},
): Promise<PricedCart> {
  const items = normalise(rawItems);
  const ids = items.map((i) => i.variantId);
  const rows = await db
    .select({
      variantId: s.variants.id,
      sku: s.variants.sku,
      size: s.variants.size,
      colour: s.variants.colour,
      override: s.variants.priceOverrideCents,
      base: s.products.basePriceCents,
      name: s.products.name,
      slug: s.products.slug,
      productId: s.products.id,
    })
    .from(s.variants)
    .innerJoin(s.products, and(eq(s.products.id, s.variants.productId), eq(s.products.status, "active")))
    .where(inArray(s.variants.id, ids));
  const byId = new Map(rows.map((r) => [r.variantId, r]));

  const imgs = rows.length
    ? await db
        .select({ productId: s.images.productId, variantId: s.images.variantId, url: s.images.url })
        .from(s.images)
        .where(inArray(s.images.productId, [...new Set(rows.map((r) => r.productId))]))
        .orderBy(asc(s.images.position))
    : [];
  const colourVariants = rows.length
    ? await db
        .select({ id: s.variants.id, colour: s.variants.colour, productId: s.variants.productId })
        .from(s.variants)
        .where(inArray(s.variants.productId, [...new Set(rows.map((r) => r.productId))]))
    : [];
  const colourOf = new Map(colourVariants.map((v) => [v.id, v.colour]));

  const lines: PricedLine[] = [];
  const missing: string[] = [];
  for (const it of items) {
    const r = byId.get(it.variantId);
    if (!r) {
      missing.push(it.variantId);
      continue;
    }
    const unit = r.override ?? r.base;
    const own = imgs.filter((i) => i.productId === r.productId);
    const img = own.find((i) => i.variantId && colourOf.get(i.variantId) === r.colour) ?? own[0];
    lines.push({
      variantId: it.variantId,
      qty: it.qty,
      unitPriceCents: unit,
      lineCents: unit * it.qty,
      name: r.name,
      variantLabel: `${r.colour} / ${r.size}`,
      sku: r.sku,
      slug: r.slug,
      imageUrl: img?.url ?? null,
    });
  }

  const subtotalCents = lines.reduce((a, l) => a + l.lineCents, 0);
  const discount = opts.discountCode?.trim() ? await evaluateDiscount(db, opts.discountCode, subtotalCents) : null;
  const discountCents = discount?.ok ? discount.cents : 0;

  const methods = await listShippingMethods(db);
  const method = methods.find((m) => m.id === opts.shippingMethodId) ?? null;
  const shippingCents = method?.priceCents ?? 0;

  const totalCents = subtotalCents - discountCents + shippingCents;
  return {
    lines,
    missing,
    subtotalCents,
    discount,
    discountCents,
    shippingCents,
    shippingMethod: method ? { id: method.id, name: method.name, estDays: method.estDays } : null,
    totalCents,
    taxCents: vatIncluded(totalCents),
  };
}
