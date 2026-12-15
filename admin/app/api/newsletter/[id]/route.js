import { NextResponse } from "next/server";
import { withAdmin } from "../../../../lib/auth.js";
import db from "../../../../lib/db.js";
import { badRequest, notFound } from "../../../../lib/http.js";

export const PATCH = withAdmin(async (request, context) => {
  const { id } = await context.params;
  if (!/^\d+$/.test(id)) throw notFound("Subscriber not found.");
  const body = await request.json().catch(() => ({}));
  if (typeof body?.isActive !== "boolean") throw badRequest("isActive must be true or false.");
  const result = await db.query(
    `UPDATE newsletter_subscribers
     SET is_active = $2,
         unsubscribed_at = CASE WHEN $2 THEN NULL ELSE NOW() END,
         subscribed_at = CASE WHEN $2 AND NOT is_active THEN NOW() ELSE subscribed_at END
     WHERE id = $1 RETURNING id`,
    [id, body.isActive],
  );
  if (!result.rowCount) throw notFound("Subscriber not found.");
  return NextResponse.json({ ok: true });
});

export const DELETE = withAdmin(async (request, context) => {
  const { id } = await context.params;
  if (!/^\d+$/.test(id)) throw notFound("Subscriber not found.");
  const result = await db.query("DELETE FROM newsletter_subscribers WHERE id = $1", [id]);
  if (!result.rowCount) throw notFound("Subscriber not found.");
  return NextResponse.json({ deleted: true });
});
