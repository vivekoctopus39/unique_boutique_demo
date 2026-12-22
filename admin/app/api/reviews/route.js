import { NextResponse } from "next/server";
import { withAdmin } from "../../../lib/auth.js";
import db from "../../../lib/db.js";
import { SELECT, parseReview, toDto } from "../../../lib/reviews.js";

export const GET = withAdmin(async (request) => {
  const result = await db.query(`${SELECT} ORDER BY review_date DESC, id DESC`);
  const all = result.rows.map(toDto);
  const counts = {
    all: all.length,
    live: all.filter((r) => r.isPublished).length,
    hidden: all.filter((r) => !r.isPublished).length,
  };
  const status = request.nextUrl.searchParams.get("status");
  const reviews =
    status === "live" ? all.filter((r) => r.isPublished)
      : status === "hidden" ? all.filter((r) => !r.isPublished)
      : all;
  return NextResponse.json({ counts, reviews });
});

export const POST = withAdmin(async (request) => {
  const r = parseReview(await request.json().catch(() => ({})));
  const inserted = await db.query(
    `INSERT INTO reviews (customer_name, location, rating, body, image_url, review_date, is_published)
     VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
    [r.customerName, r.location, r.rating, r.body, r.imageUrl, r.reviewDate, r.isPublished],
  );
  const row = await db.query(`${SELECT} WHERE id = $1`, [inserted.rows[0].id]);
  return NextResponse.json({ review: toDto(row.rows[0]) }, { status: 201 });
});
