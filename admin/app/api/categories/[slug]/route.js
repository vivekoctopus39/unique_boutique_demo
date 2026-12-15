import { NextResponse } from "next/server";
import { withAdmin } from "../../../../lib/auth.js";
import db from "../../../../lib/db.js";
import { badRequest, notFound, str } from "../../../../lib/http.js";

const isImageUrl = (v) => /^\/api\/images\/\d+$/.test(v) || /^https:\/\/[^\s]+$/.test(v);

export const PUT = withAdmin(async (request, context) => {
  const { slug } = await context.params;
  const body = await request.json().catch(() => ({}));
  const navLabel = str(body.navLabel, 40);
  const title = str(body.title, 80);
  const eyebrow = str(body.eyebrow, 80);
  const description = typeof body.description === "string" ? body.description.trim().slice(0, 400) : "";
  const bannerUrl = str(body.bannerUrl, 500);
  if (navLabel.length < 2) throw badRequest("Enter a menu label.");
  if (title.length < 2) throw badRequest("Enter a page title.");
  if (!isImageUrl(bannerUrl)) throw badRequest("Upload a banner image.");
  if (typeof body.isVisible !== "boolean") throw badRequest("isVisible must be true or false.");

  const result = await db.query(
    `UPDATE categories
     SET nav_label = $2, title = $3, eyebrow = $4, description = $5, banner_url = $6,
         is_visible = $7, updated_at = NOW()
     WHERE slug = $1 RETURNING slug`,
    [slug, navLabel, title, eyebrow, description, bannerUrl, body.isVisible],
  );
  if (!result.rowCount) throw notFound("Category not found.");
  return NextResponse.json({ ok: true });
});
