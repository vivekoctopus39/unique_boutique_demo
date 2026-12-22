// Applies the idempotent SQL migrations in order.
// Usage: npm run db:migrate   (reads DATABASE_URL from .env.local)
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import pg from "pg";

const MIGRATIONS = ["auth_migration.sql", "orders_migration.sql", "products_migration.sql", "content_migration.sql", "settings_migration.sql", "videos_migration.sql", "payments_migration.sql", "festival_migration.sql", "reviews_migration.sql", "highlights_migration.sql", "announcement_migration.sql", "showcase_migration.sql", "live_migration.sql", "tailor_fit_migration.sql", "product_rating_migration.sql", "hero_migration.sql", "prebooking_migration.sql"];
const root = path.dirname(fileURLToPath(import.meta.url));

if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL is not set");
  process.exit(1);
}

const client = new pg.Client({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_SSL === "true" ? { rejectUnauthorized: false } : false,
});

await client.connect();
try {
  for (const file of MIGRATIONS) {
    const sql = await readFile(path.join(root, "..", "queries", file), "utf8");
    await client.query("BEGIN");
    await client.query(sql);
    await client.query("COMMIT");
    console.log(`applied ${file}`);
  }
} catch (error) {
  await client.query("ROLLBACK").catch(() => {});
  console.error("Migration failed:", error.message);
  process.exitCode = 1;
} finally {
  await client.end();
}
