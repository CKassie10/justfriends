import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

// All money is integer cents in ZAR, VAT-inclusive.

export const productStatus = pgEnum("product_status", ["draft", "active", "archived"]);
export const discountType = pgEnum("discount_type", ["percent", "fixed"]);
export const orderStatus = pgEnum("order_status", ["pending", "paid", "fulfilled", "cancelled"]);

export const products = pgTable("product", {
  id: uuid("id").primaryKey().defaultRandom(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  description: text("description").notNull().default(""),
  basePriceCents: integer("base_price_cents").notNull(),
  status: productStatus("status").notNull().default("draft"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const variants = pgTable(
  "variant",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    sku: text("sku").notNull().unique(),
    size: text("size").notNull(),
    colour: text("colour").notNull(),
    stock: integer("stock").notNull().default(0),
    priceOverrideCents: integer("price_override_cents"),
    position: integer("position").notNull().default(0),
  },
  (t) => [check("variant_stock_non_negative", sql`${t.stock} >= 0`), index("variant_product_idx").on(t.productId)],
);

export const images = pgTable(
  "image",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    variantId: uuid("variant_id").references(() => variants.id, { onDelete: "set null" }),
    url: text("url").notNull(),
    alt: text("alt").notNull(),
    position: integer("position").notNull().default(0),
  },
  (t) => [index("image_product_idx").on(t.productId)],
);

export const collections = pgTable("collection", {
  id: uuid("id").primaryKey().defaultRandom(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  position: integer("position").notNull().default(0),
});

export const productCollections = pgTable(
  "product_collection",
  {
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    collectionId: uuid("collection_id")
      .notNull()
      .references(() => collections.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.productId, t.collectionId] })],
);

export const discounts = pgTable("discount", {
  id: uuid("id").primaryKey().defaultRandom(),
  code: text("code").notNull().unique(), // stored upper-case
  type: discountType("type").notNull(),
  value: integer("value").notNull(), // percent (1-100) or cents
  minSubtotalCents: integer("min_subtotal_cents"),
  startsAt: timestamp("starts_at", { withTimezone: true }),
  endsAt: timestamp("ends_at", { withTimezone: true }),
  maxUses: integer("max_uses"),
  usedCount: integer("used_count").notNull().default(0),
});

export const shippingMethods = pgTable("shipping_method", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  carrier: text("carrier").notNull().default(""),
  priceCents: integer("price_cents").notNull(),
  regions: jsonb("regions").$type<string[]>().notNull().default([]), // empty = all of South Africa
  estDays: text("est_days").notNull().default(""),
  active: boolean("active").notNull().default(true),
  position: integer("position").notNull().default(0),
});

export type ShippingAddress = {
  line1: string;
  line2?: string;
  suburb: string;
  city: string;
  province: string;
  postalCode: string;
  country: "ZA";
};

export const orders = pgTable(
  "order",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    number: text("number").notNull().unique(),
    email: text("email").notNull(),
    name: text("name").notNull(),
    phone: text("phone").notNull().default(""),
    status: orderStatus("status").notNull().default("pending"),
    currency: text("currency").notNull().default("ZAR"),
    subtotalCents: integer("subtotal_cents").notNull(),
    discountCents: integer("discount_cents").notNull().default(0),
    shippingCents: integer("shipping_cents").notNull(),
    taxCents: integer("tax_cents").notNull(),
    totalCents: integer("total_cents").notNull(),
    discountId: uuid("discount_id").references(() => discounts.id),
    discountCode: text("discount_code"),
    shippingMethodId: uuid("shipping_method_id")
      .notNull()
      .references(() => shippingMethods.id),
    shippingMethodName: text("shipping_method_name").notNull(),
    shippingAddress: jsonb("shipping_address").$type<ShippingAddress>().notNull(),
    provider: text("provider").notNull(),
    providerRef: text("provider_ref").unique(),
    lookupToken: text("lookup_token").notNull().unique(), // 256-bit random, base64url
    needsReview: boolean("needs_review").notNull().default(false),
    note: text("note"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    paidAt: timestamp("paid_at", { withTimezone: true }),
  },
  (t) => [index("order_email_idx").on(t.email)],
);

export const orderItems = pgTable(
  "order_item",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    variantId: uuid("variant_id")
      .notNull()
      .references(() => variants.id),
    qty: integer("qty").notNull(),
    unitPriceCents: integer("unit_price_cents").notNull(),
    // Snapshots, so the order still reads correctly if the catalogue changes.
    name: text("name").notNull(),
    variantLabel: text("variant_label").notNull(),
    sku: text("sku").notNull(),
  },
  (t) => [check("order_item_qty_positive", sql`${t.qty} > 0`), index("order_item_order_idx").on(t.orderId)],
);

// Stock held for a checkout in progress.
// Available stock = variant.stock - sum(qty of unexpired reservations).
export const reservations = pgTable(
  "reservation",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    variantId: uuid("variant_id")
      .notNull()
      .references(() => variants.id, { onDelete: "cascade" }),
    orderId: uuid("order_id").references(() => orders.id, { onDelete: "cascade" }),
    qty: integer("qty").notNull(),
    sessionId: text("session_id").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  },
  (t) => [index("reservation_variant_idx").on(t.variantId), index("reservation_order_idx").on(t.orderId)],
);

// Every processed provider event, so a re-delivered webhook is a no-op.
export const webhookEvents = pgTable("webhook_event", {
  eventId: text("event_id").primaryKey(),
  provider: text("provider").notNull(),
  receivedAt: timestamp("received_at", { withTimezone: true }).notNull().defaultNow(),
});

export const customers = pgTable("customer", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull().unique(),
  name: text("name"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// Backing store for the mock payment provider only. Drop when a real provider is live.
export const mockPayments = pgTable("mock_payment", {
  ref: text("ref").primaryKey(),
  orderId: uuid("order_id")
    .notNull()
    .references(() => orders.id, { onDelete: "cascade" }),
  amountCents: integer("amount_cents").notNull(),
  currency: text("currency").notNull(),
  status: text("status").$type<"pending" | "paid" | "cancelled">().notNull().default("pending"),
  returnUrl: text("return_url").notNull(),
  cancelUrl: text("cancel_url").notNull(),
});
