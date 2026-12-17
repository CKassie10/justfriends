export const CURRENCY = "ZAR";
// South African VAT. Prices are VAT-inclusive, so VAT is extracted from the total.
export const VAT_RATE_PERCENT = 15;
export const RESERVATION_TTL_MINUTES = Number(process.env.RESERVATION_TTL_MINUTES ?? 15);
export const MAX_QTY_PER_LINE = 10;
export const MAX_CART_LINES = 30;

export const PROVINCES = [
  "Eastern Cape",
  "Free State",
  "Gauteng",
  "KwaZulu-Natal",
  "Limpopo",
  "Mpumalanga",
  "Northern Cape",
  "North West",
  "Western Cape",
] as const;

export function appUrl(): string {
  return (process.env.APP_URL ?? "http://localhost:3000").replace(/\/$/, "");
}
