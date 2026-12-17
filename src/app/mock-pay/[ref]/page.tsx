import { eq } from "drizzle-orm";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDb, schema as s } from "@/db";
import { formatCents } from "@/lib/money";
import { mockAllowed } from "@/lib/payments";
import { settleMockPayment } from "./actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Test payment", robots: { index: false } };

export default async function MockPayPage({ params }: { params: Promise<{ ref: string }> }) {
  const { ref } = await params;
  if (!mockAllowed()) notFound();
  const db = await getDb();
  const [p] = await db.select().from(s.mockPayments).where(eq(s.mockPayments.ref, ref));
  if (!p) notFound();
  const [order] = await db.select({ number: s.orders.number }).from(s.orders).where(eq(s.orders.id, p.orderId));

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <p className="label mb-2 inline-block bg-ink px-2 py-1 text-paper">Test mode</p>
      <h1 className="display text-3xl">Test payment</h1>
      <p className="mt-3 text-mute">
        This page stands in for the payment provider while one is being chosen. No card is needed and no money moves.
      </p>
      <dl className="mt-8 border-y border-ink/15 py-4 text-sm">
        <div className="flex justify-between py-1">
          <dt className="text-mute">Order</dt>
          <dd>{order?.number}</dd>
        </div>
        <div className="flex justify-between py-1">
          <dt className="text-mute">Amount</dt>
          <dd className="font-semibold">{formatCents(p.amountCents)}</dd>
        </div>
      </dl>
      {p.status === "pending" ? (
        <div className="mt-8 grid gap-3">
          <form action={settleMockPayment.bind(null, p.ref, "paid")}>
            <button className="btn-primary w-full">Approve test payment</button>
          </form>
          <form action={settleMockPayment.bind(null, p.ref, "cancelled")}>
            <button className="btn-secondary w-full">Cancel payment</button>
          </form>
        </div>
      ) : (
        <p className="mt-8">This test payment has already been {p.status}.</p>
      )}
    </div>
  );
}
