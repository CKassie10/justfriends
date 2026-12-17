// Seeds the catalogue if it is empty: `npm run db:seed`.
import { getDb } from "./index";
import { seedIfEmpty } from "./seed-data";

async function main() {
  const db = await getDb();
  const seeded = await seedIfEmpty(db);
  console.log(seeded ? "Seeded catalogue." : "Catalogue already has products; nothing changed.");
  process.exit(0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
