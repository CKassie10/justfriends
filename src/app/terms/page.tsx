import type { Metadata } from "next";
import Link from "next/link";
import { StaticPage } from "@/components/StaticPage";

export const metadata: Metadata = { title: "Terms" };

export default function TermsPage() {
  return (
    <StaticPage title="Terms" draft>
      <p>These terms apply when you buy from Just Friends, operated by [registered business name] ([registration number]). [Have these terms reviewed by a legal adviser before launch.]</p>
      <h2>Orders</h2>
      <p>Your order is accepted once payment is confirmed and we email you an order confirmation. If we cannot supply an item you have paid for, we will refund you in full.</p>
      <h2>Prices and payment</h2>
      <p>All prices are in South African rand and include VAT at 15%. Delivery costs are shown at checkout before you pay. Payment is processed by our payment provider on its own secure page.</p>
      <h2>Delivery and returns</h2>
      <p>
        See <Link href="/returns">delivery and returns</Link>, which forms part of these terms.
      </p>
      <h2>Product images</h2>
      <p>We try to show colours and prints accurately, but they may look slightly different on your screen.</p>
      <h2>Your information</h2>
      <p>
        We handle your personal information as described in our <Link href="/privacy">privacy notice</Link>.
      </p>
      <h2>Law</h2>
      <p>These terms are governed by the laws of South Africa. Nothing in them limits your rights under the Consumer Protection Act.</p>
      <h2>Contact</h2>
      <p>
        Questions about these terms? <Link href="/contact">Contact us</Link>.
      </p>
    </StaticPage>
  );
}
