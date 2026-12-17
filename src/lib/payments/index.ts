import { mockProvider } from "./mock";
import type { PaymentProvider } from "./types";

const providers: Record<string, PaymentProvider> = {
  mock: mockProvider,
  // payfast: payfastProvider,
  // yoco: yocoProvider,
  // paystack: paystackProvider,
};

export function mockAllowed(): boolean {
  return process.env.NODE_ENV !== "production" || process.env.ALLOW_MOCK_PAYMENTS === "true";
}

export function getProvider(name = process.env.PAYMENT_PROVIDER ?? "mock"): PaymentProvider {
  const p = providers[name];
  if (!p) throw new Error(`Unknown payment provider "${name}".`);
  if (name === "mock" && !mockAllowed()) {
    throw new Error("The mock payment provider is disabled in production. Configure a real provider.");
  }
  return p;
}

export type { PaymentProvider, PaymentEvent } from "./types";
