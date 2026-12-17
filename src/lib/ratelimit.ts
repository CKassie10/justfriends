import { headers } from "next/headers";

// Fixed-window limiter held in memory. Good for a single server process; move
// to a shared store (Redis/Upstash) before running more than one instance.
const g = globalThis as unknown as { __jfRate?: Map<string, { count: number; resetAt: number }> };
const buckets = (g.__jfRate ??= new Map());

export async function clientIp(): Promise<string> {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
}

/** Returns true when the caller is within the limit. */
export async function rateLimit(name: string, limit: number, windowSeconds: number): Promise<boolean> {
  const key = `${name}:${await clientIp()}`;
  const now = Date.now();
  const b = buckets.get(key);
  if (!b || b.resetAt < now) {
    buckets.set(key, { count: 1, resetAt: now + windowSeconds * 1000 });
    if (buckets.size > 10_000) for (const [k, v] of buckets) if (v.resetAt < now) buckets.delete(k);
    return true;
  }
  b.count += 1;
  return b.count <= limit;
}
