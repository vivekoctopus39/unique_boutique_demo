import { NextResponse } from "next/server";
import { withAdmin } from "../../../lib/auth.js";
import db from "../../../lib/db.js";
import { SELECT, parseSlide, toDto } from "../../../lib/hero.js";

/** All hero slides in display order. */
export const GET = withAdmin(async () => {
  const result = await db.query(`${SELECT} ORDER BY position, id`);
  return NextResponse.json({ slides: result.rows.map(toDto) });
});

export const POST = withAdmin(async (request) => {
  const s = parseSlide(await request.json().catch(() => ({})));
  // New slides go to the end of the carousel.
  const inserted = await db.query(
    `INSERT INTO hero_slides (eyebrow, title, description, signature, image_url, cta_label, cta_href, tone, is_published, position)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, (SELECT COALESCE(MAX(position), 0) + 1 FROM hero_slides))
     RETURNING id`,
    [s.eyebrow, s.title, s.description, s.signature, s.imageUrl, s.ctaLabel, s.ctaHref, s.tone, s.isPublished],
  );
  const row = await db.query(`${SELECT} WHERE id = $1`, [inserted.rows[0].id]);
  return NextResponse.json({ slide: toDto(row.rows[0]) }, { status: 201 });
});
