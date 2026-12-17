import { randomBytes } from "node:crypto";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema as s } from "@/db";
import { verify, webhookSecret } from "./signature";
import type { PaymentProvider } from "./types";

// A stand-in provider so the whole purchase path can be exercised before a
// real provider is chosen. It behaves like one: a hosted page (/mock-pay/[ref]),
// a signed webhook, and a status lookup. No money moves.

export const MOCK_SIGNATURE_HEADER = "x-jf-mock-signature";

const eventSchema = z.object({
  eventId: z.string().min(8),
  type: z.enum(["payment.paid", "payment.cancelled"]),
  ref: z.string().min(8),
  amountCents: z.number().int().nonnegative(),
  currency: z.string().length(3),
});

export const mockProvider: PaymentProvider = {
  name: "mock",

  async createCheckout(input) {
    const db = await getDb();
    const ref = `mock_${randomBytes(16).toString("hex")}`;
    await db.insert(s.mockPayments).values({
      ref,
      orderId: input.orderId,
      amountCents: input.amountCents,
      currency: input.currency,
      returnUrl: input.returnUrl,
      cancelUrl: input.cancelUrl,
    });
    return { ref, redirectUrl: `/mock-pay/${ref}` };
  },

  async verifyWebhook(rawBody, headers) {
    if (!verify(rawBody, headers.get(MOCK_SIGNATURE_HEADER), webhookSecret())) return null;
    try {
      return eventSchema.parse(JSON.parse(rawBody));
    } catch {
      return null;
    }
  },

  async getPayment(ref) {
    const db = await getDb();
    const [p] = await db.select().from(s.mockPayments).where(eq(s.mockPayments.ref, ref));
    return p ? { status: p.status, amountCents: p.amountCents, currency: p.currency } : null;
  },
};
