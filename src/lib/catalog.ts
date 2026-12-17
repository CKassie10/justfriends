import { and, asc, desc, eq, gt, inArray, sql } from "drizzle-orm";
import { unstable_cache } from "next/cache";
import { getDb, schema as s } from "@/db";

export type CatalogVariant = {
  id: string;
  sku: string;
  size: string;
  colour: string;
  priceCents: number;
  available: number; // stock minus unexpired reservations
};

export type CatalogImage = { url: string; alt: string; colour: string | null };

export type CatalogProduct = {
  id: string;
  slug: string;
  name: string;
  description: string;
  priceCents: number; // lowest variant price
  createdAt: string;
  collections: string[];
  variants: CatalogVariant[];
  images: CatalogImage[];
  soldOut: boolean;
};

const SIZE_ORDER = ["XS", "S", "M", "L", "XL", "XXL", "3XL"];

async function loadCatalog(): Promise<CatalogProduct[]> {
  const db = await getDb();
  const [prods, vars, imgs, pcs, reserved] = await Promise.all([
    db.select().from(s.products).where(eq(s.products.status, "active")).orderBy(desc(s.products.createdAt)),
    db.select().from(s.variants).orderBy(asc(s.variants.position)),
    db.select().from(s.images).orderBy(asc(s.images.position)),
    db
      .select({ productId: s.productCollections.productId, slug: s.collections.slug })
      .from(s.productCollections)
      .innerJoin(s.collections, eq(s.collections.id, s.productCollections.collectionId)),
    db
      .select({ variantId: s.reservations.variantId, qty: sql<number>`sum(${s.reservations.qty})::int` })
      .from(s.reservations)
      .where(gt(s.reservations.expiresAt, new Date()))
      .groupBy(s.reservations.variantId),
  ]);
  const held = new Map(reserved.map((r) => [r.variantId, r.qty]));
  const colourOf = new Map(vars.map((v) => [v.id, v.colour]));

  return prods.map((p) => {
    const variants = vars
      .filter((v) => v.productId === p.id)
      .map((v) => ({
        id: v.id,
        sku: v.sku,
        size: v.size,
        colour: v.colour,
        priceCents: v.priceOverrideCents ?? p.basePriceCents,
        available: Math.max(0, v.stock - (held.get(v.id) ?? 0)),
      }));
    return {
      id: p.id,
      slug: p.slug,
      name: p.name,
      description: p.description,
      priceCents: variants.length ? Math.min(...variants.map((v) => v.priceCents)) : p.basePriceCents,
      createdAt: p.createdAt.toISOString(),
      collections: pcs.filter((c) => c.productId === p.id).map((c) => c.slug),
      variants,
      images: imgs
        .filter((i) => i.productId === p.id)
        .map((i) => ({ url: i.url, alt: i.alt, colour: i.variantId ? (colourOf.get(i.variantId) ?? null) : null })),
      soldOut: variants.every((v) => v.available <= 0),
    };
  });
}

// The catalogue is small (well under 500 SKUs), so it is cached whole and
// filtered in memory. The "catalog" tag is revalidated whenever stock changes.
export const getCatalog = unstable_cache(loadCatalog, ["catalog"], { tags: ["catalog"], revalidate: 60 });

export async function getProduct(slug: string): Promise<CatalogProduct | undefined> {
  return (await getCatalog()).find((p) => p.slug === slug);
}

export const getCollections = unstable_cache(
  async () => {
    const db = await getDb();
    return db.select({ slug: s.collections.slug, name: s.collections.name }).from(s.collections).orderBy(asc(s.collections.position));
  },
  ["collections"],
  { tags: ["catalog"], revalidate: 300 },
);

export type ListingQuery = { q?: string; collection?: string; size?: string; colour?: string; sort?: string };

export function filterCatalog(all: CatalogProduct[], f: ListingQuery): CatalogProduct[] {
  const q = f.q?.trim().toLowerCase();
  let out = all.filter((p) => {
    if (f.collection && !p.collections.includes(f.collection)) return false;
    if (f.size && !p.variants.some((v) => v.size === f.size && v.available > 0)) return false;
    if (f.colour && !p.variants.some((v) => v.colour === f.colour)) return false;
    if (q && !`${p.name} ${p.description} ${p.collections.join(" ")}`.toLowerCase().includes(q)) return false;
    return true;
  });
  if (f.sort === "price-asc") out = [...out].sort((a, b) => a.priceCents - b.priceCents);
  else if (f.sort === "price-desc") out = [...out].sort((a, b) => b.priceCents - a.priceCents);
  return out; // default: newest first (query order)
}

export function facets(all: CatalogProduct[]) {
  const sizes = new Set<string>();
  const colours = new Set<string>();
  for (const p of all) for (const v of p.variants) (sizes.add(v.size), colours.add(v.colour));
  const rank = (x: string) => (SIZE_ORDER.indexOf(x) === -1 ? 99 : SIZE_ORDER.indexOf(x));
  return { sizes: [...sizes].sort((a, b) => rank(a) - rank(b)), colours: [...colours].sort() };
}

/** Image to show for a product, preferring the given colour. */
export function imageFor(p: CatalogProduct, colour?: string | null): CatalogImage | undefined {
  return (colour && p.images.find((i) => i.colour === colour)) || p.images[0];
}

/** Live (uncached) availability for a set of variants. Used at add-to-cart and checkout. */
export async function liveAvailability(variantIds: string[]): Promise<Map<string, number>> {
  if (!variantIds.length) return new Map();
  const db = await getDb();
  const rows = await db
    .select({
      id: s.variants.id,
      stock: s.variants.stock,
      held: sql<number>`coalesce((select sum(r.qty) from reservation r where r.variant_id = ${s.variants.id} and r.expires_at > now()), 0)::int`,
    })
    .from(s.variants)
    .innerJoin(s.products, and(eq(s.products.id, s.variants.productId), eq(s.products.status, "active")))
    .where(inArray(s.variants.id, variantIds));
  return new Map(rows.map((r) => [r.id, Math.max(0, r.stock - r.held)]));
}
