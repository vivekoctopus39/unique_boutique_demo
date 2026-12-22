import { NextResponse } from "next/server";
import { withAdmin } from "../../../../lib/auth.js";
import db, { transaction } from "../../../../lib/db.js";
import { badRequest, notFound } from "../../../../lib/http.js";
import { parseProduct, columns, writeSizes, toDto } from "../_product.js";

export const GET = withAdmin(async (request, context) => {
  const { id } = await context.params;
  const product = await db.query("SELECT * FROM products WHERE id = $1", [id]);
  if (!product.rows[0]) throw notFound("Product not found.");
  const sizes = await db.query(
    "SELECT label, stock_qty, price FROM product_sizes WHERE product_id = $1 ORDER BY position, label",
    [id],
  );
  return NextResponse.json({ product: toDto(product.rows[0], sizes.rows) });
});

export const PUT = withAdmin(async (request, context) => {
  const { id } = await context.params;
  const body = await request.json().catch(() => ({}));
  const data = parseProduct(body);
  const product = await transaction(async (client) => {
    const updated = await client.query(
      `UPDATE products SET
         title=$1, category=$2, subcategory=$3, premium_line=$4, price=$5, mrp=$6, image_url=$7,
         hover_image_url=$8, fabric=$9, color=$10, work=$11, badge=$12, is_new_arrival=$13,
         is_exclusive=$14, on_sale=$15, sale_ends_at=$16, prebook_deposit=$17, prebook_delivery=$18,
         prebook_slots_left=$19, prebook_note=$20, is_published=$21, hover_video_url=$22,
         offers_tailor_fit=$23, rating=$24, review_count=$25, show_rating=$26, updated_at=NOW()
       WHERE id = $27 RETURNING *`,
      [...columns(data), id],
    );
    if (!updated.rows[0]) throw notFound("Product not found.");
    await writeSizes(client, id, data.sizes);
    return updated.rows[0];
  });
  return NextResponse.json({ product: toDto(product, data.sizes.map((s) => ({ label: s.label, stock_qty: s.stockQty, price: s.price }))) });
});

export const PATCH = withAdmin(async (request, context) => {
  const { id } = await context.params;
  const body = await request.json().catch(() => ({}));
  // Quick toggles from the product list: { isPublished } or { offersTailorFit }.
  let result;
  if (typeof body?.isPublished === "boolean") {
    result = await db.query(
      "UPDATE products SET is_published = $2, updated_at = NOW() WHERE id = $1 RETURNING id",
      [id, body.isPublished],
    );
  } else if (typeof body?.offersTailorFit === "boolean") {
    result = await db.query(
      "UPDATE products SET offers_tailor_fit = $2, updated_at = NOW() WHERE id = $1 RETURNING id",
      [id, body.offersTailorFit],
    );
  } else {
    throw badRequest("Send isPublished or offersTailorFit as true or false.");
  }
  if (!result.rowCount) throw notFound("Product not found.");
  return NextResponse.json({ ok: true });
});

export const DELETE = withAdmin(async (request, context) => {
  const { id } = await context.params;
  const used = await db.query("SELECT 1 FROM order_items WHERE product_id = $1 LIMIT 1", [id]);
  if (used.rowCount) {
    const result = await db.query(
      "UPDATE products SET is_published = FALSE, updated_at = NOW() WHERE id = $1",
      [id],
    );
    if (!result.rowCount) throw notFound("Product not found.");
    return NextResponse.json({ deleted: false, unpublished: true });
  }
  const result = await db.query("DELETE FROM products WHERE id = $1", [id]);
  if (!result.rowCount) throw notFound("Product not found.");
  return NextResponse.json({ deleted: true });
});
