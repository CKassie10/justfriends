import type { Metadata } from "next";
import Link from "next/link";
import { StaticPage } from "@/components/StaticPage";

export const metadata: Metadata = { title: "Privacy notice" };

export default function PrivacyPage() {
  return (
    <StaticPage title="Privacy notice" draft>
      <p>This notice explains what personal information Just Friends collects when you shop with us, and why. [Have this notice reviewed against the Protection of Personal Information Act (POPIA) before launch.]</p>
      <h2>Who we are</h2>
      <p>[Registered business name], [address]. Our Information Officer is [name], contactable at [email].</p>
      <h2>What we collect</h2>
      <ul>
        <li>Contact details: your name, email address and phone number.</li>
        <li>Your delivery address.</li>
        <li>What you ordered and what you paid.</li>
      </ul>
      <p>We never see or store your card details. Payments are made on our payment provider&rsquo;s own secure page.</p>
      <h2>Why we collect it</h2>
      <ul>
        <li>To process, deliver and support your order.</li>
        <li>To keep the tax and accounting records the law requires.</li>
      </ul>
      <h2>Who we share it with</h2>
      <p>Only the companies that help us fulfil your order: our payment provider [name], our courier [name] and our hosting and email providers [names]. We do not sell your information.</p>
      <h2>Cookies</h2>
      <p>We use one essential cookie to hold your checkout session, and your browser&rsquo;s local storage to remember your cart. We do not use advertising or tracking cookies.</p>
      <h2>How long we keep it</h2>
      <p>Order records are kept for [number] years to meet our legal obligations, then deleted or anonymised.</p>
      <h2>Your rights</h2>
      <p>
        You can ask to see, correct or delete your personal information, or object to how we use it. <Link href="/contact">Contact us</Link> to make a request. You may also complain to the Information Regulator of South Africa.
      </p>
    </StaticPage>
  );
}
