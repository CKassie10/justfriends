import { sql } from "drizzle-orm";
import type { Db } from "./index";
import * as s from "./schema";

// The starting catalogue, built from the product photos in /public/products.
// PRICES, STOCK, DESCRIPTIONS AND THE SHIPPING RATE ARE PLACEHOLDERS. Edit them
// here (then reset the dev database) or directly in the database.

const TEE_PRICE = 25000; // R250.00 placeholder
const HOODIE_PRICE = 55000; // R550.00 placeholder
const SIZES = ["S", "M", "L", "XL", "XXL"];
const STOCK_PER_VARIANT = 10; // placeholder

type SeedProduct = {
  slug: string;
  name: string;
  description: string;
  price: number;
  collections: string[];
  status?: "draft" | "active";
  // colour -> image files (first is the main image for that colour)
  colours: Record<string, string[]>;
  extraImages?: string[];
};

const tee = "Graphic tee, regular fit.";

const PRODUCTS: SeedProduct[] = [
  { slug: "i-love-durban-tee", name: "I Love Durban Tee", description: tee, price: TEE_PRICE, collections: ["tees", "durban"], colours: { White: ["i-love-durban-mockup-white"], Black: ["i-love-durban-mockup-black"] }, extraImages: ["i-love-durban-mockup-both"] },
  { slug: "welcome-to-durban-tee", name: "Welcome to Durban Tee", description: tee, price: TEE_PRICE, collections: ["tees", "durban"], colours: { White: ["welcome-to-durban-white"] } },
  { slug: "gusheshe-tee", name: "Gusheshe Tee", description: tee, price: TEE_PRICE, collections: ["tees", "culture"], colours: { Black: ["gusheshe-black"], White: ["gusheshe-white"] } },
  { slug: "big-5-safari-tee", name: "Big 5 Safari Tee", description: tee, price: TEE_PRICE, collections: ["tees", "wild"], colours: { White: ["big-5-safari-white"], Black: ["big-5-safari-black"] } },
  { slug: "big-5-jungle-tee", name: "Big 5 Jungle Tee", description: tee, price: TEE_PRICE, collections: ["tees", "wild"], colours: { White: ["big-5-jungle-white"] } },
  { slug: "ubuntu-tee", name: "Ubuntu Tee", description: tee, price: TEE_PRICE, collections: ["tees", "culture"], colours: { White: ["ubuntu-white"], Black: ["ubuntu-black"] } },
  { slug: "zibheke-tee", name: "Zibheke Tee", description: "Graphic tee with chest print and back print, regular fit.", price: TEE_PRICE, collections: ["tees", "culture"], colours: { Black: ["zibheke-black-back", "zibheke-black-front"] } },
  { slug: "nyembe-292-tee", name: "Dorothy Nyembe 292 Tee", description: tee, price: TEE_PRICE, collections: ["tees", "durban"], colours: { White: ["nyembe-292-white"] } },
  { slug: "lembede-292-tee", name: "Anton Lembede 292 Tee", description: "Graphic tee with chest print and back print, regular fit.", price: TEE_PRICE, collections: ["tees", "durban"], colours: { Black: ["lembede-292-black-back"], White: ["lembede-292-white-front"] } },
  { slug: "butterfly-tee", name: "Butterfly Tee", description: "Graphic tee with chest print and back print, regular fit.", price: TEE_PRICE, collections: ["tees"], colours: { White: ["butterfly-white-back", "butterfly-white-front"] } },
  { slug: "butterfly-trio-tee", name: "Butterfly Trio Tee", description: tee, price: TEE_PRICE, collections: ["tees"], colours: { Black: ["butterfly-trio-black"] } },
  { slug: "do-what-makes-you-happy-tee", name: "Do What Makes You Happy Tee", description: tee, price: TEE_PRICE, collections: ["tees"], colours: { White: ["do-what-makes-you-happy-white"] } },
  { slug: "rising-sun-tee", name: "Rising Sun Tee", description: tee, price: TEE_PRICE, collections: ["tees"], colours: { White: ["rising-sun-white"] } },
  { slug: "mandela-tee", name: "Mandela Tee", description: tee, price: TEE_PRICE, collections: ["tees", "culture"], colours: { White: ["mandela-white"], Black: ["mandela-black"] } },
  { slug: "zuma-portrait-tee", name: "Zuma Portrait Tee", description: "Graphic tee with chest print and back print, regular fit.", price: TEE_PRICE, collections: ["tees", "culture"], colours: { Black: ["zuma-portrait-black"] } },
  { slug: "zuma-graffiti-tee", name: "Zuma Graffiti Tee", description: tee, price: TEE_PRICE, collections: ["tees", "culture"], colours: { Black: ["zuma-graffiti-black"] } },
  { slug: "zuma-hoodie", name: "Zuma Hoodie", description: "Pullover hoodie with front and back print.", price: HOODIE_PRICE, collections: ["hoodies", "culture"], colours: { Black: ["zuma-hoodie-black-back", "zuma-hoodie-black-front"], White: ["zuma-hoodie-white-front", "zuma-hoodie-white-back"] } },
  // Draft: uses a third-party character. Set to "active" only once licensing is confirmed.
  { slug: "labubu-tee", name: "Labubu Tee", description: "Graphic tee with chest print and back print, regular fit.", price: TEE_PRICE, collections: ["tees"], status: "draft", colours: { Black: ["labubu-black-back", "labubu-black-front"] } },
];

const COLLECTIONS = [
  { slug: "tees", name: "Tees" },
  { slug: "hoodies", name: "Hoodies" },
  { slug: "durban", name: "Durban" },
  { slug: "culture", name: "Culture" },
  { slug: "wild", name: "Wild" },
];

const sku = (slug: string, colour: string, size: string) =>
  `JF-${slug.replace(/-(tee|hoodie)$/, "").toUpperCase()}-${colour.slice(0, 3).toUpperCase()}-${size}`;

export async function seedIfEmpty(db: Db): Promise<boolean> {
  const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(s.products);
  if (n > 0) return false;

  await db.transaction(async (tx) => {
    const cols = await tx
      .insert(s.collections)
      .values(COLLECTIONS.map((c, i) => ({ ...c, position: i })))
      .returning();
    const colId = new Map(cols.map((c) => [c.slug, c.id]));

    const base = Date.now();
    for (const [i, p] of PRODUCTS.entries()) {
      const [prod] = await tx
        .insert(s.products)
        .values({
          slug: p.slug,
          name: p.name,
          description: p.description,
          basePriceCents: p.price,
          status: p.status ?? "active",
          // Earlier in the list = newer, so "Newest" sorting follows this order.
          createdAt: new Date(base - i * 60_000),
        })
        .returning();
      await tx
        .insert(s.productCollections)
        .values(p.collections.map((c) => ({ productId: prod.id, collectionId: colId.get(c)! })));

      let pos = 0;
      let vpos = 0;
      for (const [colour, files] of Object.entries(p.colours)) {
        const vs = await tx
          .insert(s.variants)
          .values(
            SIZES.map((size) => ({
              productId: prod.id,
              sku: sku(p.slug, colour, size),
              size,
              colour,
              stock: STOCK_PER_VARIANT,
              position: vpos++,
            })),
          )
          .returning();
        for (const [fi, f] of files.entries()) {
          const view = f.endsWith("-back") ? ", back" : f.endsWith("-front") ? ", front" : "";
          await tx.insert(s.images).values({
            productId: prod.id,
            variantId: vs[0].id,
            url: `/products/${f}.jpg`,
            alt: `${p.name} in ${colour.toLowerCase()}${view}`,
            position: pos++,
          });
        }
      }
      for (const f of p.extraImages ?? []) {
        await tx.insert(s.images).values({ productId: prod.id, url: `/products/${f}.jpg`, alt: `${p.name}, both colours`, position: pos++ });
      }
    }

    await tx.insert(s.shippingMethods).values({
      name: "Standard delivery",
      carrier: "To be confirmed",
      priceCents: 10000, // R100.00 placeholder until carriers and rates are decided
      regions: [],
      estDays: "3 to 5 working days",
    });

    await tx.insert(s.discounts).values({ code: "FRIENDS10", type: "percent", value: 10 });
  });
  return true;
}
