import { NextResponse } from "next/server";
import { withAdmin } from "../../../../lib/auth.js";
import db, { transaction } from "../../../../lib/db.js";
import { badRequest } from "../../../../lib/http.js";

export const PATCH = withAdmin(async (request) => {
  const body = await request.json().catch(() => ({}));
  const slugs = Array.isArray(body?.slugs) ? body.slugs.map(String) : [];
  const existing = await db.query("SELECT slug FROM categories");
  const known = new Set(existing.rows.map((r) => r.slug));
  if (slugs.length !== known.size || !slugs.every((s) => known.has(s)) || new Set(slugs).size !== slugs.length) {
    throw badRequest("Send every category exactly once.");
  }
  await transaction(async (client) => {
    for (const [index, slug] of slugs.entries()) {
      await client.query("UPDATE categories SET sort_order = $2, updated_at = NOW() WHERE slug = $1", [slug, index]);
    }
  });
  return NextResponse.json({ ok: true });
});
