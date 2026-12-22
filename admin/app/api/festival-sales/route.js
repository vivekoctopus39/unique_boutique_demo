import { NextResponse } from "next/server";
import { withAdmin } from "../../../lib/auth.js";
import db, { transaction } from "../../../lib/db.js";
import { badRequest, str } from "../../../lib/http.js";
import { STATUS_SQL, assertProductsAvailable, festivalPrice } from "./_sale.js";

const MAX_PRODUCTS = 200;
// Lets a start time picked a moment ago in the form still count as "now".
const START_GRACE_MS = 5 * 60 * 1000;

export const GET = withAdmin(async () => {
  const [sales, products] = await Promise.all([
    db.query(
      `SELECT fs.id, fs.festival_name, fs.discount_percent, fs.starts_at, fs.ends_at,
              fs.stopped_at, fs.created_at, fs.show_on_home, fs.home_tagline, ${STATUS_SQL} AS status
       FROM festival_sales fs
       ORDER BY (fs.stopped_at IS NULL AND fs.ends_at > NOW()) DESC, fs.starts_at DESC, fs.id DESC
       LIMIT 100`,
    ),
    db.query(
      `SELECT fp.sale_id, p.id, p.title, p.image_url, p.price, p.mrp
       FROM festival_sale_products fp
       JOIN products p ON p.id = fp.product_id
       ORDER BY p.title`,
    ),
  ]);

  const bySale = new Map();
  for (const row of products.rows) {
    const list = bySale.get(String(row.sale_id)) ?? [];
    list.push(row);
    bySale.set(String(row.sale_id), list);
  }

  return NextResponse.json({
    sales: sales.rows.map((s) => {
      const percent = Number(s.discount_percent);
      return {
        id: String(s.id),
        festivalName: s.festival_name,
        discountPercent: percent,
        startsAt: s.starts_at,
        endsAt: s.ends_at,
        stoppedAt: s.stopped_at,
        createdAt: s.created_at,
        status: s.status,
        showOnHome: s.show_on_home,
        homeTagline: s.home_tagline,
        products: (bySale.get(String(s.id)) ?? []).map((p) => ({
          id: p.id,
          title: p.title,
          image: p.image_url,
          basePrice: Number(p.price),
          // The festival price replaces the actual price, so it comes off that alone.
          salePrice: festivalPrice(p.mrp === null ? Number(p.price) : Number(p.mrp), percent),
        })),
      };
    }),
  });
});

export const POST = withAdmin(async (request) => {
  const body = await request.json().catch(() => ({}));

  const festivalName = str(body.festivalName, 120);
  if (festivalName.length < 2) throw badRequest("Enter a festival name.");

  const discountPercent = Math.round(Number(body.discountPercent) * 100) / 100;
  if (!Number.isFinite(discountPercent) || discountPercent <= 0 || discountPercent > 100) {
    throw badRequest("Discount must be more than 0% and at most 100%.");
  }

  const now = Date.now();
  let startsAt = new Date(now);
  if (body.startsAt) {
    startsAt = new Date(body.startsAt);
    if (Number.isNaN(startsAt.getTime())) throw badRequest("Start date is not valid.");
    if (startsAt.getTime() < now - START_GRACE_MS) throw badRequest("The start date can't be in the past.");
  }
  const endsAt = new Date(body.endsAt);
  if (Number.isNaN(endsAt.getTime())) throw badRequest("Choose when the sale ends.");
  if (endsAt <= startsAt || endsAt.getTime() <= now) throw badRequest("The sale must end after it starts.");

  const showOnHome = body.showOnHome !== false;
  const homeTagline = str(body.homeTagline, 160);

  const productIds = [...new Set(Array.isArray(body.productIds) ? body.productIds.filter((id) => typeof id === "string") : [])];
  if (productIds.length === 0) throw badRequest("Choose at least one product.");
  if (productIds.length > MAX_PRODUCTS) throw badRequest(`A sale can include at most ${MAX_PRODUCTS} products.`);

  const id = await transaction(async (client) => {
    await assertProductsAvailable(client, productIds);
    const inserted = await client.query(
      `INSERT INTO festival_sales (festival_name, discount_percent, starts_at, ends_at, show_on_home, home_tagline)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
      [festivalName, discountPercent, startsAt.toISOString(), endsAt.toISOString(), showOnHome, homeTagline],
    );
    const saleId = inserted.rows[0].id;
    await client.query(
      `INSERT INTO festival_sale_products (sale_id, product_id)
       SELECT $1, unnest($2::text[])`,
      [saleId, productIds],
    );
    return String(saleId);
  });

  return NextResponse.json({ sale: { id } }, { status: 201 });
});
