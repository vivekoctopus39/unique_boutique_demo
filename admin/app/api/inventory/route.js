import { NextResponse } from "next/server";
import { withAdmin } from "../../../lib/auth.js";
import db from "../../../lib/db.js";
import { badRequest, likePattern, notFound } from "../../../lib/http.js";

async function getLowStockThreshold() {
  const result = await db.query("SELECT low_stock_threshold FROM store_settings WHERE id");
  return result.rows[0]?.low_stock_threshold ?? 3;
}

export const GET = withAdmin(async (request) => {
  const sp = request.nextUrl.searchParams;
  const LOW_STOCK = await getLowStockThreshold();
  const where = [];
  const params = [];
  if (sp.get("q")) {
    params.push(likePattern(sp.get("q")));
    where.push(`(p.title ILIKE $${params.length} OR p.id ILIKE $${params.length})`);
  }
  // A filter picks products that have at least one matching size; every size of
  // those products is still returned so the admin's size dropdown is complete.
  let sizeMatch = null;
  if (sp.get("filter") === "low") {
    params.push(LOW_STOCK);
    sizeMatch = `x.stock_qty BETWEEN 1 AND $${params.length}`;
  }
  if (sp.get("filter") === "out") sizeMatch = "x.stock_qty = 0";
  if (sp.get("filter") === "mto") sizeMatch = "x.stock_qty IS NULL";
  if (sizeMatch) {
    where.push(`EXISTS (SELECT 1 FROM product_sizes x WHERE x.product_id = p.id AND ${sizeMatch})`);
  }
  const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";

  const [rows, summary] = await Promise.all([
    db.query(
      // Products with the least stock come first; sizes keep their storefront order.
      `SELECT p.id, p.title, p.category, p.image_url, p.is_published, s.label, s.stock_qty, s.price,
              p.price AS base_price
       FROM product_sizes s JOIN products p ON p.id = s.product_id
       ${whereSql}
       ORDER BY MIN(s.stock_qty) OVER (PARTITION BY p.id) ASC NULLS LAST, p.title, p.id, s.position
       LIMIT 2000`,
      params,
    ),
    db.query(
      `SELECT COUNT(*) FILTER (WHERE stock_qty = 0)::int AS out,
              COUNT(*) FILTER (WHERE stock_qty BETWEEN 1 AND $1)::int AS low,
              COUNT(*) FILTER (WHERE stock_qty IS NULL)::int AS mto,
              COALESCE(SUM(stock_qty), 0)::int AS units
       FROM product_sizes`,
      [LOW_STOCK],
    ),
  ]);

  return NextResponse.json({
    lowStockThreshold: LOW_STOCK,
    summary: summary.rows[0],
    items: rows.rows.map((r) => ({
      productId: r.id,
      title: r.title,
      category: r.category,
      image: r.image_url,
      isPublished: r.is_published,
      size: r.label,
      stockQty: r.stock_qty,
      price: r.price === null ? Number(r.base_price) : Number(r.price),
    })),
  });
});

export const PATCH = withAdmin(async (request) => {
  const body = await request.json().catch(() => ({}));
  const { productId, size } = body ?? {};
  let stockQty = body?.stockQty;
  if (typeof productId !== "string" || typeof size !== "string") throw badRequest("productId and size are required.");
  if (stockQty !== null) {
    stockQty = Number(stockQty);
    if (!Number.isInteger(stockQty) || stockQty < 0 || stockQty > 100000) {
      throw badRequest("Stock must be a whole number of 0 or more.");
    }
  }
  const result = await db.query(
    "UPDATE product_sizes SET stock_qty = $3 WHERE product_id = $1 AND label = $2 RETURNING stock_qty",
    [productId, size, stockQty],
  );
  if (!result.rowCount) throw notFound("Size not found.");
  return NextResponse.json({ stockQty: result.rows[0].stock_qty });
});
