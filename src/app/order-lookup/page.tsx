import type { Metadata } from "next";
import { OrderLookupForm } from "@/components/OrderLookupForm";

export const metadata: Metadata = { title: "Find my order" };

export default function OrderLookupPage() {
  return (
    <div className="container-page max-w-xl pt-10">
      <h1 className="display text-3xl">Find my order</h1>
      <p className="mt-3 text-mute">There are no accounts to log in to. Enter the email address you ordered with and your order number, and we will email you a private link to your order.</p>
      <OrderLookupForm />
    </div>
  );
}
