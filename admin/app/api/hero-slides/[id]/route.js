import { NextResponse } from "next/server";
import { withAdmin } from "../../../../lib/auth.js";
import db, { transaction } from "../../../../lib/db.js";
import { badRequest, notFound } from "../../../../lib/http.js";
import { SELECT, parseSlide, toDto } from "../../../../lib/hero.js";

async function slideId(context) {
  const { id } = await context.params;
  if (!/^\d{1,18}$/.test(id)) throw notFound("Slide not found.");
  return id;
}

export const PUT = withAdmin(async (request, context) => {
  const id = await slideId(context);
  const s = parseSlide(await request.json().catch(() => ({})));
  const result = await db.query(
    `UPDATE hero_slides
     SET eyebrow = $2, title = $3, description = $4, signature = $5, image_url = $6,
         cta_label = $7, cta_href = $8, tone = $9, is_published = $10, updated_at = NOW()
     WHERE id = $1`,
    [id, s.eyebrow, s.title, s.description, s.signature, s.imageUrl, s.ctaLabel, s.ctaHref, s.tone, s.isPublished],
  );
  if (!result.rowCount) throw notFound("Slide not found.");
  const row = await db.query(`${SELECT} WHERE id = $1`, [id]);
  return NextResponse.json({ slide: toDto(row.rows[0]) });
});

/**
 * { isPublished } — show or hide on the store.
 * { move: "up" | "down" } — swap places with the neighbouring slide.
 */
export const PATCH = withAdmin(async (request, context) => {
  const id = await slideId(context);
  const body = await request.json().catch(() => ({}));

  if (body?.move === "up" || body?.move === "down") {
    await transaction(async (client) => {
      // Renumber first so positions are distinct, then swap with the neighbour.
      const rows = (await client.query("SELECT id FROM hero_slides ORDER BY position, id FOR UPDATE")).rows.map((r) => String(r.id));
      const index = rows.indexOf(String(id));
      if (index < 0) throw notFound("Slide not found.");
      const other = body.move === "up" ? index - 1 : index + 1;
      if (other < 0 || other >= rows.length) return;
      [rows[index], rows[other]] = [rows[other], rows[index]];
      await client.query(
        `UPDATE hero_slides s SET position = o.n
         FROM unnest($1::bigint[]) WITH ORDINALITY AS o(id, n)
         WHERE s.id = o.id`,
        [rows],
      );
    });
    return NextResponse.json({ ok: true });
  }

  if (typeof body?.isPublished !== "boolean") throw badRequest("Nothing to change.");
  const result = await db.query(
    "UPDATE hero_slides SET is_published = $2, updated_at = NOW() WHERE id = $1",
    [id, body.isPublished],
  );
  if (!result.rowCount) throw notFound("Slide not found.");
  return NextResponse.json({ ok: true });
});

export const DELETE = withAdmin(async (request, context) => {
  const id = await slideId(context);
  const result = await db.query("DELETE FROM hero_slides WHERE id = $1", [id]);
  if (!result.rowCount) throw notFound("Slide not found.");
  return NextResponse.json({ deleted: true });
});
