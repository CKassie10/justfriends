import Image from "next/image";
import Link from "next/link";
import heroImage from "../../public/hero/just-friends-hero-light.png";
import { colourCount, ProductCard, productKind } from "@/components/ProductCard";
import { ProductRail } from "@/components/ProductRail";
import { getCatalog, imageFor, type CatalogProduct } from "@/lib/catalog";
import { formatCents } from "@/lib/money";

export const dynamic = "force-dynamic"; // catalogue data is cached and tag-revalidated in lib/catalog

const COLLECTIONS = [
  {
    slug: "durban",
    label: "Durban",
    blurb: "The city on your chest. I Love Durban, Welcome to Durban and the 292 portrait tees.",
    image: "/products/welcome-to-durban-white.jpg",
    frame: "aspect-[4/5]",
  },
  {
    slug: "culture",
    label: "Culture",
    blurb: "Icons, slang and spirit. Gusheshe, Ubuntu, Mandela and the Zuma prints.",
    image: "/products/gusheshe-black.jpg",
    frame: "aspect-square md:mt-24",
  },
  {
    slug: "wild",
    label: "Wild",
    blurb: "The Big 5, on safari and in the jungle.",
    image: "/products/big-5-safari-black.jpg",
    frame: "aspect-[16/9] md:col-span-2",
  },
];

// Products featured in the dark "Inventory" block, in order. Falls back to the newest products.
const FEATURED = ["zuma-hoodie", "i-love-durban-tee", "gusheshe-tee"];

// Essentials: the core range, i.e. every design that comes in both black and white.
const isEssential = (p: CatalogProduct) => ["Black", "White"].every((c) => p.variants.some((v) => v.colour === c));

function sizeStock(p: CatalogProduct) {
  const sizes = new Map<string, boolean>();
  for (const v of p.variants) sizes.set(v.size, (sizes.get(v.size) ?? false) || v.available > 0);
  return [...sizes];
}

function stockLabel(p: CatalogProduct) {
  if (p.soldOut) return "Sold out";
  const total = p.variants.reduce((n, v) => n + v.available, 0);
  return total <= 5 ? "Low stock" : "In stock";
}

export default async function HomePage() {
  const catalog = await getCatalog();
  const featured = [...FEATURED.map((s) => catalog.find((p) => p.slug === s)), ...catalog].filter(
    (p, i, all): p is CatalogProduct => !!p && all.findIndex((q) => q?.id === p.id) === i,
  );
  const [lead, ...side] = featured.slice(0, 3);

  return (
    <>
      {/* Hero: the Just Friends banner only. It carries its own lettering and has a light background, so it sits under the
          header with no overlay text and its edges fade into the page. Its width is capped so the banner plus the
          button row fit on the first screen (100svh minus header space and ~7rem for the buttons). Motion: the banner
          eases in, then zooms very slowly; the buttons fade up after it. All defined in globals.css. */}
      <section aria-labelledby="hero-title" className="overflow-hidden">
        <h1 id="hero-title" className="sr-only">
          Just Friends: clothing and more
        </h1>
        <div className="hero-intro mx-auto" style={{ width: "min(100%, calc((100svh - 17rem) * 1672 / 941))", minWidth: "min(100%, 36rem)" }}>
          <Image
            src={heroImage}
            alt="Just Friends, clothing and more: the crew framed inside the just friends lettering outside the 292 store"
            priority
            placeholder="blur"
            sizes="100vw"
            className="hero-breathe h-auto w-full [mask-composite:intersect] [mask-image:linear-gradient(to_bottom,transparent,black_6%,black_94%,transparent),linear-gradient(to_right,transparent,black_4%,black_96%,transparent)]"
          />
        </div>
        <div className="hero-fade flex flex-wrap justify-center gap-3 px-4 pb-12 pt-6 md:pb-16" style={{ animationDelay: "700ms" }}>
          <Link href="/products" className="btn-ink">
            Explore the collection
          </Link>
          <Link href="/products?collection=culture" className="btn-secondary">
            Shop culture
          </Link>
        </div>
      </section>

      <ProductRail
        title="New in"
        id="new-in"
        action={
          <Link href="/products" className="strike-hover mr-2 flex min-h-11 items-center text-xs font-bold uppercase tracking-[0.2em]">
            View all
          </Link>
        }
      >
        {catalog.slice(0, 8).map((p, i) => (
          <li key={p.id} className="w-[75vw] shrink-0 snap-start sm:w-[340px] md:w-[380px]">
            <ProductCard product={p} priority={i < 3} />
          </li>
        ))}
      </ProductRail>

      {/* Essentials: 3:4 cards in a snap-scrolling row; the other colour fades in on hover. */}
      <div className="border-t border-ink">
        <ProductRail
          title="Essentials"
          id="essentials"
          action={
            <span className="mr-2 hidden text-xs font-bold uppercase tracking-[0.2em] text-mute sm:inline">Black &amp; white</span>
          }
        >
          {catalog.filter(isEssential).map((p) => (
            <li key={p.id} className="w-[75vw] shrink-0 snap-start sm:w-[340px] md:w-[380px]">
              <ProductCard product={p} variant="essential" />
            </li>
          ))}
        </ProductRail>
      </div>

      {/* Collections: sticky copy on the left, staggered image collage on the right. */}
      <section aria-labelledby="collections" className="border-t border-ink py-20 md:py-32">
        <div className="container-page grid gap-12 md:grid-cols-12 md:px-12">
          <div className="h-fit md:sticky md:top-40 md:col-span-4">
            <h2 id="collections" className="display mb-10 text-5xl leading-[0.92] md:mb-12 md:text-6xl">
              Three
              <br />
              collections
            </h2>
            <ul className="space-y-10">
              {COLLECTIONS.map((c) => (
                <li key={c.slug} className="border-l-2 border-ink pl-6">
                  <h3 className="display mb-3 text-2xl">
                    <Link href={`/products?collection=${c.slug}`} className="strike-hover">
                      {c.label}
                    </Link>
                  </h3>
                  <p className="text-sm font-light leading-relaxed tracking-wide">{c.blurb}</p>
                </li>
              ))}
            </ul>
          </div>
          <ul className="grid grid-cols-1 gap-6 md:col-span-8 md:grid-cols-2 md:gap-8">
            {COLLECTIONS.map((c) => (
              <li key={c.slug} className={c.frame}>
                <Link href={`/products?collection=${c.slug}`} className="group relative block h-full overflow-hidden bg-line">
                  <img src={c.image} alt="" width={1000} height={1250} loading="lazy" className="mono-reveal h-full w-full object-cover object-[50%_40%]" />
                  <span className="display absolute bottom-0 left-0 bg-ink px-4 py-3 text-2xl text-paper">Shop {c.label}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Inventory: dark block with live stock and crossed-out sold-out sizes. */}
      {lead && (
        <section aria-labelledby="inventory" className="on-ink -mb-24 overflow-hidden bg-ink py-20 text-paper md:py-32">
          <div className="container-page md:px-12">
            <h2 id="inventory" className="sr-only">
              In stock now
            </h2>
            <p aria-hidden className="display mb-12 select-none text-[17vw] leading-none text-paper/10 md:mb-24 md:text-[11rem]">
              Inventory
            </p>
            <ul className="grid gap-16 md:grid-cols-12">
              {[lead, ...side].map((p, i) => {
                const img = imageFor(p);
                const isLead = i === 0;
                return (
                  <li key={p.id} className={isLead ? "md:col-span-6 md:-mt-24" : i === 1 ? "md:col-span-3 md:mt-12" : "md:col-span-3 md:mt-48"}>
                    <Link href={`/products/${p.slug}`} className="group block">
                      <div className="mb-8 aspect-[3/4] overflow-hidden bg-paper/10">
                        {img && <img src={img.url} alt={img.alt} width={1000} height={1250} loading="lazy" className="mono-reveal h-full w-full object-cover" />}
                      </div>
                      {isLead ? (
                        <div className="flex flex-wrap items-end justify-between gap-4 uppercase">
                          <div>
                            <p className="mb-2 text-xs font-bold tracking-[0.2em] text-red-400">[ {stockLabel(p)} ]</p>
                            <h3 className="display text-4xl md:text-5xl">{p.name}</h3>
                            <p className="mt-2 text-xs text-paper/60">
                              {productKind(p)} / {colourCount(p)} / {formatCents(p.priceCents)}
                            </p>
                          </div>
                          <p className="space-x-4 font-mono text-sm" aria-label="Sizes">
                            {sizeStock(p).map(([size, ok]) => (
                              <span key={size} className={ok ? "" : "line-through opacity-30"}>
                                {size}
                                {!ok && <span className="sr-only"> (sold out)</span>}
                              </span>
                            ))}
                          </p>
                        </div>
                      ) : (
                        <div className="uppercase">
                          <h3 className="display text-3xl">{p.name}</h3>
                          <div className="mt-4 flex justify-between font-mono text-xs">
                            <span className={p.soldOut ? "text-red-400" : ""}>{stockLabel(p)}</span>
                            <span className="text-paper/60">{formatCents(p.priceCents)}</span>
                          </div>
                        </div>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>
      )}
    </>
  );
}
