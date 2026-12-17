import { revalidateTag } from "next/cache";
import { applyPaymentEvent } from "@/lib/orders";
import { getProvider } from "@/lib/payments";

export const dynamic = "force-dynamic";

// Payment provider webhook. This, not the browser's return URL, is what marks an order paid.
export async function POST(req: Request) {
  const rawBody = await req.text(); // the signature covers the raw bytes, so read before parsing
  let provider;
  try {
    provider = getProvider();
  } catch {
    return new Response("payments not configured", { status: 503 });
  }
  let event;
  try {
    event = await provider.verifyWebhook(rawBody, req.headers);
  } catch (e) {
    console.error("webhook verification is misconfigured", e);
    return new Response("payments not configured", { status: 503 });
  }
  if (!event) return new Response("invalid signature", { status: 400 });

  try {
    const outcome = await applyPaymentEvent(provider.name, event);
    if (outcome === "processed") revalidateTag("catalog", "max"); // stock changed
    return Response.json({ received: true, outcome });
  } catch (e) {
    console.error("webhook failed", e);
    return new Response("could not process event", { status: 500 }); // provider will retry
  }
}
