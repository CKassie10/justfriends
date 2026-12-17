import Link from "next/link";

export default function NotFound() {
  return (
    <div className="container-page py-24">
      <p className="label text-mute">404</p>
      <h1 className="display mt-2 text-3xl md:text-4xl">We can&rsquo;t find that page</h1>
      <p className="mt-4 text-mute">It may have moved, or the product may no longer be available.</p>
      <Link href="/products" className="btn-ink mt-8">
        Shop all
      </Link>
    </div>
  );
}
