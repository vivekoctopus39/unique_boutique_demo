import { NextResponse } from "next/server";
import { withAdmin } from "../../../../lib/auth.js";
import db from "../../../../lib/db.js";
import { badRequest, notFound } from "../../../../lib/http.js";
import { SELECT, parseReview, toDto } from "../../../../lib/reviews.js";

async function reviewId(context) {
  const { id } = await context.params;
  if (!/^\d+$/.test(id)) throw notFound("Review not found.");
  return id;
}

export const PUT = withAdmin(async (request, context) => {
  const id = await reviewId(context);
  const r = parseReview(await request.json().catch(() => ({})));
  const result = await db.query(
    `UPDATE reviews
     SET customer_name = $2, location = $3, rating = $4, body = $5, image_url = $6,
         review_date = $7, is_published = $8, updated_at = NOW()
     WHERE id = $1`,
    [id, r.customerName, r.location, r.rating, r.body, r.imageUrl, r.reviewDate, r.isPublished],
  );
  if (!result.rowCount) throw notFound("Review not found.");
  const row = await db.query(`${SELECT} WHERE id = $1`, [id]);
  return NextResponse.json({ review: toDto(row.rows[0]) });
});

/** Show or hide on the store without opening the editor. */
export const PATCH = withAdmin(async (request, context) => {
  const id = await reviewId(context);
  const body = await request.json().catch(() => ({}));
  if (typeof body?.isPublished !== "boolean") throw badRequest("isPublished must be true or false.");
  const result = await db.query(
    "UPDATE reviews SET is_published = $2, updated_at = NOW() WHERE id = $1",
    [id, body.isPublished],
  );
  if (!result.rowCount) throw notFound("Review not found.");
  return NextResponse.json({ ok: true });
});

export const DELETE = withAdmin(async (request, context) => {
  const id = await reviewId(context);
  const result = await db.query("DELETE FROM reviews WHERE id = $1", [id]);
  if (!result.rowCount) throw notFound("Review not found.");
  return NextResponse.json({ deleted: true });
});
