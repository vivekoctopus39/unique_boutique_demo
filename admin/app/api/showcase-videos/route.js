import { NextResponse } from "next/server";
import { withAdmin } from "../../../lib/auth.js";
import db from "../../../lib/db.js";
import { badRequest } from "../../../lib/http.js";
import { SELECT, parseShowcase, toDto } from "../../../lib/showcase.js";

/** All showcase videos in display order, plus the products they can link to. */
export const GET = withAdmin(async () => {
  const [videos, products] = await Promise.all([
    db.query(`${SELECT} ORDER BY v.position, v.id`),
    db.query("SELECT id, title, category, is_published FROM products ORDER BY title"),
  ]);
  return NextResponse.json({
    videos: videos.rows.map(toDto),
    products: products.rows.map((p) => ({ id: p.id, title: p.title, category: p.category, isPublished: p.is_published })),
  });
});

export const POST = withAdmin(async (request) => {
  const v = parseShowcase(await request.json().catch(() => ({})));
  if (v.productId) {
    const found = await db.query("SELECT 1 FROM products WHERE id = $1", [v.productId]);
    if (!found.rowCount) throw badRequest("That product no longer exists.");
  }
  // New videos go to the end of the carousel.
  const inserted = await db.query(
    `INSERT INTO showcase_videos (title, video_url, poster_url, product_id, is_published, position)
     VALUES ($1, $2, $3, $4, $5, (SELECT COALESCE(MAX(position), 0) + 1 FROM showcase_videos))
     RETURNING id`,
    [v.title, v.videoUrl, v.posterUrl, v.productId, v.isPublished],
  );
  const row = await db.query(`${SELECT} WHERE v.id = $1`, [inserted.rows[0].id]);
  return NextResponse.json({ video: toDto(row.rows[0]) }, { status: 201 });
});
