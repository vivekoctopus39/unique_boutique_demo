import { badRequest, notFound } from "../../../lib/http.js";

// A sale is "open" (live or upcoming) until it is stopped or its end time passes.
// A product may belong to only one open sale at a time.
export const OPEN_SALE = "fs.stopped_at IS NULL AND fs.ends_at > NOW()";

export const STATUS_SQL = `
  CASE
    WHEN fs.stopped_at IS NOT NULL THEN 'stopped'
    WHEN fs.ends_at <= NOW() THEN 'ended'
    WHEN fs.starts_at > NOW() THEN 'upcoming'
    ELSE 'active'
  END`;

/**
 * Keep in step with festivalPrice in the storefront's lib/pricing.ts.
 * Callers pass the product's actual price (mrp) when it has one — the discount
 * comes off that, not off an already-discounted sell price.
 */
export const festivalPrice = (price, percent) => Math.round(price * (100 - percent)) / 100;

export function parseSaleId(id) {
  if (!/^\d{1,18}$/.test(id)) throw notFound("Festival sale not found.");
  return id;
}

/** Locks the sale row and returns it, or throws if it is missing or no longer open. */
export async function lockOpenSale(client, saleId) {
  const result = await client.query(
    `SELECT fs.id, fs.festival_name, ${STATUS_SQL} AS status
     FROM festival_sales fs WHERE fs.id = $1 FOR UPDATE`,
    [saleId],
  );
  const sale = result.rows[0];
  if (!sale) throw notFound("Festival sale not found.");
  if (sale.status === "stopped" || sale.status === "ended") {
    throw badRequest("This sale has finished, so its products can't be changed.");
  }
  return sale;
}

/**
 * Locks the given products and throws if any is missing or already in another
 * open sale. Locking the product rows serialises concurrent assignments.
 */
export async function assertProductsAvailable(client, productIds, exceptSaleId = null) {
  const found = await client.query(
    "SELECT id, title FROM products WHERE id = ANY($1::text[]) FOR UPDATE",
    [productIds],
  );
  if (found.rowCount !== productIds.length) throw badRequest("One of the chosen products no longer exists.");

  const taken = await client.query(
    `SELECT p.title, fs.festival_name
     FROM festival_sale_products fp
     JOIN festival_sales fs ON fs.id = fp.sale_id
     JOIN products p ON p.id = fp.product_id
     WHERE fp.product_id = ANY($1::text[]) AND ${OPEN_SALE}
       AND ($2::bigint IS NULL OR fs.id <> $2)
     LIMIT 1`,
    [productIds, exceptSaleId],
  );
  if (taken.rows[0]) {
    const { title, festival_name: name } = taken.rows[0];
    throw badRequest(`${title} is already in ${name}. Remove it there first.`);
  }
}
