import { mkdirSync } from "node:fs";
import path from "node:path";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import * as schema from "./schema";

export type Db = NodePgDatabase<typeof schema>;
export type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];

// One connection per process, surviving dev hot reloads.
const g = globalThis as unknown as { __jfDb?: Promise<Db> };

const MIGRATIONS = path.join(process.cwd(), "drizzle");

async function connect(): Promise<Db> {
  const url = process.env.DATABASE_URL;
  if (url) {
    const { Pool } = await import("pg");
    const { drizzle } = await import("drizzle-orm/node-postgres");
    return drizzle(new Pool({ connectionString: url }), { schema });
  }
  // No DATABASE_URL: embedded Postgres (PGlite) on disk, for local development.
  // It migrates and seeds itself on first use so `npm run dev` just works.
  const { PGlite } = await import("@electric-sql/pglite");
  const { drizzle } = await import("drizzle-orm/pglite");
  const { migrate } = await import("drizzle-orm/pglite/migrator");
  // On Vercel only /tmp is writable, so the embedded database lives there. TEMPORARY DEMO SETUP: /tmp is wiped
  // whenever Vercel starts a fresh instance, so orders and stock changes are lost and the catalogue is re-seeded.
  // Set DATABASE_URL (a real Postgres) before taking real orders.
  const dir =
    process.env.PGLITE_DIR ?? (process.env.VERCEL ? path.join("/tmp", "pglite") : path.join(process.cwd(), ".data", "pglite"));
  mkdirSync(dir, { recursive: true });
  const client = new PGlite(dir);
  const pgliteDb = drizzle(client, { schema });
  await migrate(pgliteDb, { migrationsFolder: MIGRATIONS });
  const db = pgliteDb as unknown as Db; // same query API as node-postgres
  const { seedIfEmpty } = await import("./seed-data");
  await seedIfEmpty(db);
  return db;
}

export function getDb(): Promise<Db> {
  if (!g.__jfDb) {
    g.__jfDb = connect().catch((e) => {
      g.__jfDb = undefined; // let the next request retry instead of caching the failure
      throw e;
    });
  }
  return g.__jfDb;
}

export { schema };
