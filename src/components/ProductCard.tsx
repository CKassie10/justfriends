import Link from "next/link";
import { imageFor, type CatalogProduct } from "@/lib/catalog";
import { formatCents } from "@/lib/money";

const TAGS: Record<string, string> = { durban: "Durban", culture: "Culture", wild: "Wild" };

export function productKind(p: CatalogProduct) {
  return p.collections.includes("hoodies") ? "Pullover hoodie" : "Graphic tee";
}

export function colourCount(p: CatalogProduct) {
  const n = new Set(p.variants.map((v) => v.colour)).size;
  return `${n} ${n === 1 ? "colour" : "colours"}`;
}

// Default: 4:5 image, second shot of the same colour fades in on hover.
// "essential": 3:4 image, falls back to the other colour's shot on hover, monospace price.
export function ProductCard({
  product,
  colour,
  priority = false,
  variant = "default",
}: {
  product: CatalogProduct;
  colour?: string;
  priority?: boolean;
  variant?: "default" | "essential";
}) {
  const essential = variant === "essential";
  const img = imageFor(product, colour);
  const alt =
    img &&
    (product.images.find((i) => i.url !== img.url && i.colour === img.colour) ??
      (essential ? product.images.find((i) => i.url !== img.url) : undefined));
  const tag = product.soldOut ? "Sold out" : product.collections.map((c) => TAGS[c]).find(Boolean);

  return (
    <Link href={`/products/${product.slug}`} className="group block">
      <div className={`relative overflow-hidden bg-line ${essential ? "aspect-[3/4]" : "aspect-[4/5]"}`}>
        {img && (
          <img
            src={img.url}
            alt={img.alt}
            width={1000}
            height={1250}
            loading={priority ? "eager" : "lazy"}
            decoding="async"
            className={`absolute inset-0 h-full w-full object-cover transition-all duration-700 group-hover:scale-[1.04] ${alt ? "group-hover:opacity-0" : ""}`}
          />
        )}
        {alt && (
          <img
            src={alt.url}
            alt=""
            width={1000}
            height={1250}
            loading="lazy"
            decoding="async"
            className="absolute inset-0 h-full w-full object-cover opacity-0 transition-all duration-700 group-hover:scale-[1.04] group-hover:opacity-100"
          />
        )}
        {tag && (
          <span className={`absolute right-3 top-3 px-2 py-1 text-[10px] font-bold uppercase tracking-[0.15em] ${product.soldOut ? "bg-signal text-white" : "bg-white text-ink"}`}>
            {tag}
          </span>
        )}
      </div>
      <div className="mt-4 flex items-start justify-between gap-3 uppercase">
        <div>
          <h3 className="text-sm font-bold tracking-wider group-hover:underline group-hover:underline-offset-4">{product.name}</h3>
          <p className="mt-1 text-xs text-mute">
            {productKind(product)} / {colourCount(product)}
          </p>
        </div>
        <p className={`shrink-0 text-sm ${essential ? "font-code" : "font-mono"}`}>{formatCents(product.priceCents)}</p>
      </div>
    </Link>
  );
}

export function ProductGrid({ products, colour }: { products: CatalogProduct[]; colour?: string }) {
  return (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 md:gap-x-6 md:gap-y-12 xl:grid-cols-4">
      {products.map((p, i) => (
        <li key={p.id}>
          <ProductCard product={p} colour={colour} priority={i < 4} />
        </li>
      ))}
    </ul>
  );
}
