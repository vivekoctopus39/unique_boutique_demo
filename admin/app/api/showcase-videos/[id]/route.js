import { NextResponse } from "next/server";
import { withAdmin } from "../../../../lib/auth.js";
import db, { transaction } from "../../../../lib/db.js";
import { badRequest, notFound } from "../../../../lib/http.js";
import { SELECT, parseShowcase, toDto } from "../../../../lib/showcase.js";

async function videoId(context) {
  const { id } = await context.params;
  if (!/^\d{1,18}$/.test(id)) throw notFound("Video not found.");
  return id;
}

export const PUT = withAdmin(async (request, context) => {
  const id = await videoId(context);
  const v = parseShowcase(await request.json().catch(() => ({})));
  if (v.productId) {
    const found = await db.query("SELECT 1 FROM products WHERE id = $1", [v.productId]);
    if (!found.rowCount) throw badRequest("That product no longer exists.");
  }
  const result = await db.query(
    `UPDATE showcase_videos
     SET title = $2, video_url = $3, poster_url = $4, product_id = $5, is_published = $6, updated_at = NOW()
     WHERE id = $1`,
    [id, v.title, v.videoUrl, v.posterUrl, v.productId, v.isPublished],
  );
  if (!result.rowCount) throw notFound("Video not found.");
  const row = await db.query(`${SELECT} WHERE v.id = $1`, [id]);
  return NextResponse.json({ video: toDto(row.rows[0]) });
});

/**
 * { isPublished } — show or hide on the store.
 * { move: "up" | "down" } — swap places with the neighbouring video.
 */
export const PATCH = withAdmin(async (request, context) => {
  const id = await videoId(context);
  const body = await request.json().catch(() => ({}));

  if (body?.move === "up" || body?.move === "down") {
    await transaction(async (client) => {
      // Renumber first so positions are distinct, then swap with the neighbour.
      const rows = (await client.query("SELECT id FROM showcase_videos ORDER BY position, id FOR UPDATE")).rows.map((r) => String(r.id));
      const index = rows.indexOf(String(id));
      if (index < 0) throw notFound("Video not found.");
      const other = body.move === "up" ? index - 1 : index + 1;
      if (other < 0 || other >= rows.length) return;
      [rows[index], rows[other]] = [rows[other], rows[index]];
      await client.query(
        `UPDATE showcase_videos v SET position = o.n
         FROM unnest($1::bigint[]) WITH ORDINALITY AS o(id, n)
         WHERE v.id = o.id`,
        [rows],
      );
    });
    return NextResponse.json({ ok: true });
  }

  if (typeof body?.isPublished !== "boolean") throw badRequest("Nothing to change.");
  const result = await db.query(
    "UPDATE showcase_videos SET is_published = $2, updated_at = NOW() WHERE id = $1",
    [id, body.isPublished],
  );
  if (!result.rowCount) throw notFound("Video not found.");
  return NextResponse.json({ ok: true });
});

export const DELETE = withAdmin(async (request, context) => {
  const id = await videoId(context);
  const result = await db.query("DELETE FROM showcase_videos WHERE id = $1", [id]);
  if (!result.rowCount) throw notFound("Video not found.");
  return NextResponse.json({ deleted: true });
});
