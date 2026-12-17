import type { Metadata } from "next";
import Link from "next/link";
import { StaticPage } from "@/components/StaticPage";

export const metadata: Metadata = { title: "Contact" };

export default function ContactPage() {
  return (
    <StaticPage title="Contact" draft>
      <p>Questions about an order, sizing or delivery? Get in touch and we will get back to you.</p>
      <h2>Email</h2>
      <p>[support email address]</p>
      <h2>WhatsApp</h2>
      <p>[WhatsApp number and hours]</p>
      <h2>Business details</h2>
      <p>
        [Registered business name]
        <br />
        [Registration number] · VAT number [VAT number]
        <br />
        [Physical address]
      </p>
      <h2>Order help</h2>
      <p>
        Have your order number ready. You can pull up any order on the <Link href="/order-lookup">find my order</Link> page.
      </p>
    </StaticPage>
  );
}
