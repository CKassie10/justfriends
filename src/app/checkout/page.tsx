import type { Metadata } from "next";
import { CheckoutForm } from "@/components/CheckoutForm";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Checkout", robots: { index: false } };

export default async function CheckoutPage({ searchParams }: { searchParams: Promise<{ cancelled?: string }> }) {
  const { cancelled } = await searchParams;
  return (
    <div className="container-page pt-10">
      <h1 className="display text-3xl md:text-4xl">Checkout</h1>
      {cancelled && (
        <p className="mt-4 border-2 border-ink p-4" role="status">
          Your payment was cancelled and you have not been charged. Your cart is still here if you want to try again.
        </p>
      )}
      <CheckoutForm />
    </div>
  );
}
