"use client";

import { useActionState } from "react";
import { submitOrderLookup } from "@/app/actions";

export function OrderLookupForm() {
  const [state, action, pending] = useActionState(submitOrderLookup, { sent: false });

  if (state.sent) {
    return (
      <p className="mt-8 border-2 border-ink p-4" role="status">
        If those details match an order, the link is on its way to that email address. Check your spam folder if it does not arrive within a few minutes.
      </p>
    );
  }
  return (
    <form action={action} className="mt-8 grid gap-4">
      <div>
        <label htmlFor="lookup-email" className="label mb-1 block">
          Email
        </label>
        <input id="lookup-email" name="email" type="email" autoComplete="email" required className="field" />
      </div>
      <div>
        <label htmlFor="lookup-number" className="label mb-1 block">
          Order number
        </label>
        <input id="lookup-number" name="number" required className="field" placeholder="JF-XXXXXXXX" autoCapitalize="characters" maxLength={20} />
      </div>
      {state.error && (
        <p className="text-sm font-medium" role="alert">
          <span aria-hidden="true">! </span>
          {state.error}
        </p>
      )}
      <button className="btn-ink" disabled={pending}>
        {pending ? "Sending…" : "Email me the link"}
      </button>
    </form>
  );
}
