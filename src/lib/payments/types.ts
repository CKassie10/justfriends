// Every provider is a hosted redirect: the shopper pays on the provider's page,
// so card data never reaches this app. To add PayFast, Yoco or Paystack,
// implement this interface in a new file and register it in ./index.ts.

export type PaymentStatus = "pending" | "paid" | "cancelled";

export type CreateCheckoutInput = {
  orderId: string;
  orderNumber: string;
  amountCents: number;
  currency: string;
  email: string;
  returnUrl: string; // where the provider sends the shopper afterwards (display only, never fulfil from it)
  cancelUrl: string;
};

export type PaymentEvent = {
  eventId: string; // unique per provider event; used for idempotency
  type: "payment.paid" | "payment.cancelled";
  ref: string;
  amountCents: number;
  currency: string;
};

export interface PaymentProvider {
  readonly name: string;
  /** Creates a payment at the provider and returns where to send the shopper. */
  createCheckout(input: CreateCheckoutInput): Promise<{ ref: string; redirectUrl: string }>;
  /**
   * Verifies the webhook signature over the RAW body (constant-time compare,
   * timestamp tolerance) and returns the parsed event, or null if it is not authentic.
   */
  verifyWebhook(rawBody: string, headers: Headers): Promise<PaymentEvent | null>;
  /** Asks the provider directly for the payment's current state. */
  getPayment(ref: string): Promise<{ status: PaymentStatus; amountCents: number; currency: string } | null>;
}
