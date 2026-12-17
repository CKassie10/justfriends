import type { Metadata } from "next";
import Link from "next/link";
import { StaticPage } from "@/components/StaticPage";

export const metadata: Metadata = { title: "Delivery and returns" };

export default function ReturnsPage() {
  return (
    <StaticPage title="Delivery and returns" draft>
      <h2>Delivery</h2>
      <ul>
        <li>We deliver within South Africa only.</li>
        <li>Delivery options, costs and estimated times are shown at checkout before you pay. [Carrier and rates to be confirmed.]</li>
        <li>Orders are dispatched within [number] working days of payment.</li>
      </ul>
      <h2>Changed your mind</h2>
      <p>
        You may return unworn, unwashed items with tags attached within [number] days of delivery for a refund or exchange. [Confirm the return window and who pays return shipping. For online sales, the Electronic Communications and Transactions Act gives shoppers a cooling-off period; have this section reviewed against it.]
      </p>
      <h2>Faulty or incorrect items</h2>
      <p>
        If an item arrives damaged, faulty or is not what you ordered, contact us and we will repair, replace or refund it at our cost. [Review against the Consumer Protection Act&rsquo;s rules on defective goods.]
      </p>
      <h2>How to return</h2>
      <ul>
        <li>
          <Link href="/contact">Contact us</Link> with your order number and the item you want to return.
        </li>
        <li>[Return address or courier collection process.]</li>
        <li>Refunds are paid to the original payment method within [number] working days of us receiving the item.</li>
      </ul>
    </StaticPage>
  );
}
