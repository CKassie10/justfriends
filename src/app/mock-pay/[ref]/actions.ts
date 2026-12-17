"use server";

import { randomBytes } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { getDb, schema as s } from "@/db";
import { appUrl } from "@/lib/config";
import { mockAllowed } from "@/lib/payments";
import { MOCK_SIGNATURE_HEADER } from "@/lib/payments/mock";
import { sign, webhookSecret } from "@/lib/payments/signature";

// Plays the part of the payment provider: records the outcome, then calls our
// own webhook with a signed event, exactly as a real provider would.
export async function settleMockPayment(ref: string, outcome: "paid" | "cancelled") {
  if (!mockAllowed()) throw new Error("Mock payments are disabled.");
  const db = await getDb();
  const [p] = await db
    .update(s.mockPayments)
    .set({ status: outcome })
    .where(and(eq(s.mockPayments.ref, ref), eq(s.mockPayments.status, "pending")))
    .returning();
  if (!p) redirect("/");

  const body = JSON.stringify({
    eventId: `evt_${randomBytes(12).toString("hex")}`,
    type: outcome === "paid" ? "payment.paid" : "payment.cancelled",
    ref: p.ref,
    amountCents: p.amountCents,
    currency: p.currency,
  });
  const res = await fetch(`${appUrl()}/api/webhooks/payment`, {
    method: "POST",
    headers: { "content-type": "application/json", [MOCK_SIGNATURE_HEADER]: sign(body, webhookSecret()) },
    body,
    cache: "no-store",
  });
  if (!res.ok) console.error("mock webhook delivery failed", res.status);
  redirect(outcome === "paid" ? p.returnUrl : p.cancelUrl);
}
