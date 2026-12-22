// Imports the starter catalogue (data/mockProducts.ts), category settings
// (data/categories.ts + nav labels from data/site.ts) and exhibitions
// (data/exhibitions.ts) into the database.
// Safe to re-run: existing rows are left untouched.
// Usage: npm run db:seed
import { registerHooks } from "node:module";
import { resolve } from "./ts-resolve-hook.mjs";
import pg from "pg";

registerHooks({ resolve });
const { products } = await import("../data/mockProducts.ts");
const { CATEGORY_META } = await import("../data/categories.ts");
const { NAV_ITEMS } = await import("../data/site.ts");
const { EXHIBITIONS } = await import("../data/exhibitions.ts");

const MONTHS = { Jan: 1, Feb: 2, Mar: 3, Apr: 4, May: 5, Jun: 6, Jul: 7, Aug: 8, Sep: 9, Oct: 10, Nov: 11, Dec: 12 };
/** "8 Sep 2026" -> "2026-09-08" (no timezone shifts). */
function isoDate(text) {
  const [day, month, year] = text.split(" ");
  return `${year}-${String(MONTHS[month]).padStart(2, "0")}-${day.padStart(2, "0")}`;
}

const client = new pg.Client({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_SSL === "true" ? { rejectUnauthorized: false } : false,
});

await client.connect();
let inserted = 0;
try {
  await client.query("BEGIN");
  let categoriesInserted = 0;
  for (const [position, meta] of Object.values(CATEGORY_META).entries()) {
    const navLabel = NAV_ITEMS.find((item) => item.href === `/${meta.slug}`)?.label ?? meta.title;
    const result = await client.query(
      `INSERT INTO categories (slug, nav_label, title, eyebrow, description, banner_url, sort_order)
       VALUES ($1, $2, $3, $4, $5, $6, $7) ON CONFLICT (slug) DO NOTHING`,
      [meta.slug, navLabel, meta.title, meta.eyebrow, meta.description, meta.banner, position],
    );
    categoriesInserted += result.rowCount;
  }
  console.log(`seeded ${categoriesInserted} new categories`);

  // Exhibitions have no natural key, so only seed an empty table.
  const existingExhibitions = await client.query("SELECT COUNT(*)::int AS n FROM exhibitions");
  if (existingExhibitions.rows[0].n === 0) {
    for (const e of EXHIBITIONS) {
      await client.query(
        `INSERT INTO exhibitions (city, state, venue, area, start_date, end_date, timing, image_url)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [e.city, e.state, e.venue, e.area, isoDate(e.startDate), isoDate(e.endDate), e.timing, e.image],
      );
    }
    console.log(`seeded ${EXHIBITIONS.length} exhibitions`);
  } else {
    console.log(`exhibitions already present (${existingExhibitions.rows[0].n}), skipped`);
  }

  for (const p of products) {
    const result = await client.query(
      `INSERT INTO products
         (id, slug, title, category, subcategory, premium_line, price, mrp, image_url,
          hover_image_url, hover_video_url, fabric, color, work, badge, rating, review_count,
          is_new_arrival, is_exclusive, on_sale, sale_ends_at,
          prebook_deposit, prebook_delivery, prebook_slots_left, prebook_note, created_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24,$25,$26)
       ON CONFLICT (id) DO NOTHING`,
      [
        p.id, p.slug, p.title, p.category, p.subcategory ?? null, p.premiumLine ?? null,
        p.price, p.mrp ?? null, p.image, p.hoverImage ?? null, p.hoverVideo ?? null,
        p.fabric, p.color, p.work, p.badge ?? null, p.rating, p.reviewCount,
        Boolean(p.isNewArrival), Boolean(p.isExclusive), Boolean(p.onSale), p.saleEndsAt ?? null,
        p.preBooking?.depositAmount ?? null, p.preBooking?.expectedDelivery ?? null,
        p.preBooking?.slotsLeft ?? null, p.preBooking?.note ?? null, p.createdAt,
      ],
    );
    if (result.rowCount === 0) continue;
    inserted += 1;
    // Sarees (incl. premium sarees) are draped, not stitched: no Custom Tailor-Fit by default.
    // Only newly inserted products, so an admin's later choice is never overwritten.
    if (p.category === "saree" || p.premiumLine === "saree") {
      await client.query("UPDATE products SET offers_tailor_fit = FALSE WHERE id = $1", [p.id]);
    }
    for (const [position, label] of p.sizes.entries()) {
      const madeToOrder = /made to measure/i.test(label) || Boolean(p.preBooking);
      await client.query(
        `INSERT INTO product_sizes (product_id, label, stock_qty, position)
         VALUES ($1, $2, $3, $4) ON CONFLICT DO NOTHING`,
        [p.id, label, madeToOrder ? null : 10, position],
      );
    }
  }
  await client.query("COMMIT");
  console.log(`seeded ${inserted} new products (${products.length - inserted} already present)`);
} catch (error) {
  await client.query("ROLLBACK");
  console.error("Seeding failed:", error.message);
  process.exitCode = 1;
} finally {
  await client.end();
}
