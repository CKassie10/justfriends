import { VAT_RATE_PERCENT } from "./config";

const fmt = new Intl.NumberFormat("en-ZA", { style: "currency", currency: "ZAR" });

/** Formats integer cents as rand, e.g. 25000 -> "R 250,00". */
export function formatCents(cents: number): string {
  return fmt.format(cents / 100);
}

/** VAT portion of a VAT-inclusive amount: total x 15/115, rounded to the cent. */
export function vatIncluded(totalCents: number): number {
  return Math.round((totalCents * VAT_RATE_PERCENT) / (100 + VAT_RATE_PERCENT));
}
