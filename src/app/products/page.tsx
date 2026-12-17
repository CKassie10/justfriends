import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Filters } from "@/components/Filters";
import { ProductGrid } from "@/components/ProductCard";
import { facets, filterCatalog, getCatalog, getCollections } from "@/lib/catalog";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 12;
type Search = Promise<Record<string, string | string[] | undefined>>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.slice(0, 80);

export async function generateMetadata({ searchParams }: { searchParams: Search }): Promise<Metadata> {
  const sp = await searchParams;
  const q = one(sp.q);
  return { title: q ? `Search: ${q}` : "Shop all", robots: q ? { index: false } : undefined };
}

// One listing component serves both browsing and search (?q=).
export default async function ProductsPage({ searchParams }: { searchParams: Search }) {
  const sp = await searchParams;
  const query = { q: one(sp.q), collection: one(sp.collection), size: one(sp.size), colour: one(sp.colour), sort: one(sp.sort) };
  const show = Math.min(500, Math.max(PAGE_SIZE, Number(one(sp.show)) || PAGE_SIZE));

  const [catalog, collections] = await Promise.all([getCatalog(), getCollections()]);
  const results = filterCatalog(catalog, query);
  const visible = results.slice(0, show);
  const { sizes, colours } = facets(catalog);
  const collectionName = collections.find((c) => c.slug === query.collection)?.name;

  const more = new URLSearchParams();
  for (const [k, v] of Object.entries(query)) if (v) more.set(k, v);
  more.set("show", String(show + PAGE_SIZE));

  return (
    <div className="container-page pt-10">
      <h1 className="display text-3xl md:text-4xl">{query.q ? "Search" : (collectionName ?? "Shop all")}</h1>
      <p className="mt-2 text-sm text-mute" role="status">
        {query.q ? `${results.length} ${results.length === 1 ? "result" : "results"} for “${query.q}”` : `${results.length} ${results.length === 1 ? "product" : "products"}`}
      </p>

      <div className="-mx-4 mt-4 border-y border-line bg-paper px-4 md:-mx-6 md:px-6">
        <Suspense>
          <Filters collections={collections.map((c) => ({ value: c.slug, label: c.name }))} sizes={sizes} colours={colours} />
        </Suspense>
      </div>

      <div className="pt-8">
        {visible.length ? (
          <ProductGrid products={visible} colour={query.colour} />
        ) : (
          <div className="py-16">
            <p className="text-lg">Nothing matches those filters.</p>
            <Link href="/products" className="btn-ink mt-6">
              Shop all
            </Link>
          </div>
        )}
      </div>

      {results.length > visible.length && (
        <div className="flex flex-col items-center gap-3 pt-12">
          <p className="text-sm text-mute">
            Showing {visible.length} of {results.length}
          </p>
          <Link href={`/products?${more}`} scroll={false} className="btn-secondary">
            Load more
          </Link>
        </div>
      )}
    </div>
  );
}
