import { randomInt } from "node:crypto";
import { NextResponse } from "next/server";
import { withAdmin } from "../../../lib/auth.js";
import db, { transaction } from "../../../lib/db.js";
import { badRequest, likePattern, pageParams } from "../../../lib/http.js";
import { CATEGORIES, PREMIUM_LINES, SUIT_SUBTYPES, BADGES } from "../../../lib/catalog.js";
import { parseProduct, columns, writeSizes, toDto } from "./_product.js";

export const GET = withAdmin(async (request) => {
  const sp = request.nextUrl.searchParams;
  const { page, size, offset } = pageParams(sp);
  const where = [];
  const params = [];
  if (sp.get("q")) {
    params.push(likePattern(sp.get("q")));
    where.push(`(p.title ILIKE $${params.length} OR p.id ILIKE $${params.length} OR p.fabric ILIKE $${params.length} OR p.color ILIKE $${params.length})`);
  }
  if (CATEGORIES.some((c) => c.value === sp.get("category"))) {
    params.push(sp.get("category"));
    where.push(`p.category = $${params.length}`);
  }
  if (sp.get("status") === "published") where.push("p.is_published");
  if (sp.get("status") === "draft") where.push("NOT p.is_published");
  const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";

  const [rows, count] = await Promise.all([
    db.query(
      `SELECT p.id, p.title, p.category, p.price, p.mrp, p.image_url, p.badge, p.is_published, p.offers_tailor_fit, p.created_at,
              (SELECT SUM(s.stock_qty) FROM product_sizes s WHERE s.product_id = p.id)::int AS stock,
              EXISTS (SELECT 1 FROM product_sizes s WHERE s.product_id = p.id AND s.stock_qty IS NULL) AS made_to_order,
              (SELECT COALESCE(SUM(i.quantity), 0) FROM order_items i JOIN orders o ON o.id = i.order_id
                WHERE i.product_id = p.id AND o.status <> 'cancelled')::int AS sold
       FROM products p ${whereSql}
       ORDER BY p.created_at DESC, p.id
       LIMIT ${size} OFFSET ${offset}`,
      params,
    ),
    db.query(`SELECT COUNT(*)::int AS n FROM products p ${whereSql}`, params),
  ]);

  return NextResponse.json({
    page,
    size,
    total: count.rows[0].n,
    products: rows.rows.map((p) => ({
      id: p.id,
      title: p.title,
      category: p.category,
      price: Number(p.price),
      mrp: p.mrp === null ? null : Number(p.mrp),
      image: p.image_url,
      badge: p.badge,
      isPublished: p.is_published,
      offersTailorFit: p.offers_tailor_fit,
      stock: p.stock,
      madeToOrder: p.made_to_order,
      sold: p.sold,
      createdAt: p.created_at,
    })),
  });
});

const ID_ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";
const randomSuffix = (n) => Array.from({ length: n }, () => ID_ALPHABET[randomInt(ID_ALPHABET.length)]).join("");
function slugify(text) {
  return text.toLowerCase().normalize("NFKD").replace(/[^\w\s-]/g, "").trim().replace(/[\s_-]+/g, "-").slice(0, 80) || "product";
}

export const POST = withAdmin(async (request) => {
  const body = await request.json().catch(() => ({}));
  const data = parseProduct(body);
  const prefix = CATEGORIES.find((c) => c.value === data.category).prefix;

  const product = await transaction(async (client) => {
    const id = `${prefix}-${randomSuffix(6)}`;
    let slug = slugify(data.title);
    const taken = await client.query("SELECT 1 FROM products WHERE slug = $1", [slug]);
    if (taken.rowCount) slug = `${slug}-${randomSuffix(4)}`;

    const inserted = await client.query(
      `INSERT INTO products
         (title, category, subcategory, premium_line, price, mrp, image_url, hover_image_url,
          fabric, color, work, badge, is_new_arrival, is_exclusive, on_sale, sale_ends_at,
          prebook_deposit, prebook_delivery, prebook_slots_left, prebook_note, is_published, hover_video_url,
          offers_tailor_fit, rating, review_count, show_rating, id, slug)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24,$25,$26,$27,$28)
       RETURNING *`,
      [...columns(data), id, slug],
    );
    await writeSizes(client, id, data.sizes);
    return inserted.rows[0];
  });

  return NextResponse.json(
    { product: toDto(product, data.sizes.map((s) => ({ label: s.label, stock_qty: s.stockQty, price: s.price }))) },
    { status: 201 },
  );
});
