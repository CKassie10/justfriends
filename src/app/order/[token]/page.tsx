import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ClearCart, RefreshWhilePending } from "@/components/OrderClient";
import { formatCents } from "@/lib/money";
import { getOrderByToken } from "@/lib/orders";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Your order", robots: { index: false }, referrer: "no-referrer" };

const HEADLINE = {
  pending: "Confirming your payment",
  paid: "Thank you. Your order is confirmed.",
  fulfilled: "Your order is on its way",
  cancelled: "This order was cancelled",
} as const;

// Reached from the payment provider's return URL and from the emailed link.
// It only ever DISPLAYS the order: payment is confirmed by the webhook.
export default async function OrderPage({ params }: { params: Promise<{ token: string }> }) {
  const found = await getOrderByToken((await params).token);
  if (!found) notFound();
  const { order, items } = found;
  const a = order.shippingAddress;

  return (
    <div className="container-page max-w-3xl pt-10">
      {order.status === "paid" && <ClearCart />}
      {order.status === "pending" && <RefreshWhilePending />}

      <p className="label text-mute">Order {order.number}</p>
      <h1 className="display mt-2 text-2xl md:text-3xl" role="status">
        {HEADLINE[order.status]}
      </h1>
      <p className="mt-4 max-w-prose">
        {order.status === "pending" && "We are waiting for the payment provider to confirm. This page updates by itself; you do not need to pay again."}
        {order.status === "paid" && `We have emailed a confirmation to ${order.email}. We will let you know when your order ships.`}
        {order.status === "fulfilled" && "Your order has been handed to the courier."}
        {order.status === "cancelled" && "No payment was taken for this order."}
      </p>

      <h2 className="display mt-10 text-lg">Items</h2>
      <ul className="mt-3 divide-y divide-line border-y border-line">
        {items.map((i) => (
          <li key={i.id} className="flex justify-between gap-4 py-3 text-sm">
            <div>
              <p className="font-medium">{i.name}</p>
              <p className="text-mute">
                {i.variantLabel} · Qty {i.qty}
              </p>
            </div>
            <p>{formatCents(i.unitPriceCents * i.qty)}</p>
          </li>
        ))}
      </ul>

      <dl className="mt-4 grid gap-1 text-sm">
        <div className="flex justify-between">
          <dt>Subtotal</dt>
          <dd>{formatCents(order.subtotalCents)}</dd>
        </div>
        {order.discountCents > 0 && (
          <div className="flex justify-between">
            <dt>Discount{order.discountCode ? ` (${order.discountCode})` : ""}</dt>
            <dd>−{formatCents(order.discountCents)}</dd>
          </div>
        )}
        <div className="flex justify-between">
          <dt>Delivery ({order.shippingMethodName})</dt>
          <dd>{order.shippingCents === 0 ? "Free" : formatCents(order.shippingCents)}</dd>
        </div>
        <div className="mt-2 flex justify-between border-t border-ink pt-3 text-base font-semibold">
          <dt>Total</dt>
          <dd>{formatCents(order.totalCents)}</dd>
        </div>
        <div className="flex justify-between text-mute">
          <dt>Includes VAT (15%)</dt>
          <dd>{formatCents(order.taxCents)}</dd>
        </div>
      </dl>

      <h2 className="display mt-10 text-lg">Delivery address</h2>
      <address className="mt-3 text-sm not-italic">
        {order.name}
        <br />
        {a.line1}
        {a.line2 ? `, ${a.line2}` : ""}
        <br />
        {a.suburb}, {a.city}
        <br />
        {a.province}, {a.postalCode}
      </address>

      <div className="mt-10 flex flex-wrap gap-3">
        <Link href="/products" className="btn-ink">
          Keep shopping
        </Link>
        <Link href="/contact" className="btn-secondary">
          Need help?
        </Link>
      </div>
    </div>
  );
}
