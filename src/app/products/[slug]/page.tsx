import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductGrid } from "@/components/ProductCard";
import { ProductPurchase } from "@/components/ProductPurchase";
import { getCatalog, getProduct } from "@/lib/catalog";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const product = await getProduct((await params).slug);
  if (!product) return { title: "Not found" };
  return {
    title: product.name,
    description: product.description,
    openGraph: { title: product.name, images: product.images[0] ? [product.images[0].url] : [] },
  };
}

export default async function ProductPage({ params }: Props) {
  const product = await getProduct((await params).slug);
  if (!product) notFound();
  const related = (await getCatalog()).filter((p) => p.id !== product.id && p.collections.some((c) => product.collections.includes(c))).slice(0, 4);

  return (
    <div className="container-page pt-6">
      <nav aria-label="Breadcrumb" className="text-sm text-mute">
        <Link href="/products" className="inline-flex min-h-11 items-center underline underline-offset-4">
          Shop all
        </Link>
        <span aria-hidden="true"> / </span>
        <span aria-current="page">{product.name}</span>
      </nav>

      <ProductPurchase product={product} />

      {related.length > 0 && (
        <section className="pt-20" aria-labelledby="related">
          <h2 id="related" className="display mb-6 text-2xl">
            You may also like
          </h2>
          <ProductGrid products={related} />
        </section>
      )}
    </div>
  );
}
