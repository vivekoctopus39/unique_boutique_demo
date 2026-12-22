import { NextResponse } from "next/server";
import { withAdmin } from "../../../../lib/auth.js";
import db from "../../../../lib/db.js";
import { badRequest, notFound, str } from "../../../../lib/http.js";

const isImageUrl = (v) => /^\/api\/images\/\d+$/.test(v) || /^https:\/\/[^\s]+$/.test(v);
const isIsoDate = (v) => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(`${v}T00:00:00Z`));

const SELECT = `
  SELECT id, city, state, venue, area, timing, image_url, is_published, show_on_home, home_tagline, created_at, updated_at,
         to_char(start_date, 'YYYY-MM-DD') AS start_date,
         to_char(end_date, 'YYYY-MM-DD') AS end_date,
         CASE
           WHEN end_date < (NOW() AT TIME ZONE 'Asia/Kolkata')::date THEN 'past'
           WHEN start_date <= (NOW() AT TIME ZONE 'Asia/Kolkata')::date THEN 'live'
           ELSE 'upcoming'
         END AS status
  FROM exhibitions`;

const toDto = (e) => ({
  id: String(e.id),
  city: e.city,
  state: e.state,
  venue: e.venue,
  area: e.area,
  startDate: e.start_date,
  endDate: e.end_date,
  timing: e.timing,
  imageUrl: e.image_url,
  isPublished: e.is_published,
  showOnHome: e.show_on_home,
  homeTagline: e.home_tagline,
  status: e.status,
  updatedAt: e.updated_at,
});

function parse(body = {}) {
  const city = str(body.city, 80);
  const state = str(body.state, 80);
  const venue = str(body.venue, 120);
  const area = str(body.area, 120);
  const timing = str(body.timing, 60);
  const imageUrl = str(body.imageUrl, 500);
  const homeTagline = str(body.homeTagline, 160);
  if (city.length < 2) throw badRequest("Enter the city or locality.");
  if (state.length < 2) throw badRequest("Enter the state.");
  if (venue.length < 2) throw badRequest("Enter the venue.");
  if (!isIsoDate(body.startDate) || !isIsoDate(body.endDate)) throw badRequest("Choose valid start and end dates.");
  if (body.endDate < body.startDate) throw badRequest("The end date can't be before the start date.");
  if (!isImageUrl(imageUrl)) throw badRequest("Upload a photo for the exhibition card.");
  return {
    city, state, venue, area, timing, imageUrl, homeTagline,
    startDate: body.startDate,
    endDate: body.endDate,
    isPublished: body.isPublished !== false,
    showOnHome: body.showOnHome !== false,
  };
}

export const PUT = withAdmin(async (request, context) => {
  const { id } = await context.params;
  if (!/^\d+$/.test(id)) throw notFound("Exhibition not found.");
  const body = await request.json().catch(() => ({}));
  const e = parse(body);
  const result = await db.query(
    `UPDATE exhibitions
     SET city = $2, state = $3, venue = $4, area = $5, start_date = $6, end_date = $7,
         timing = $8, image_url = $9, is_published = $10, show_on_home = $11, home_tagline = $12,
         updated_at = NOW()
     WHERE id = $1`,
    [id, e.city, e.state, e.venue, e.area, e.startDate, e.endDate, e.timing, e.imageUrl, e.isPublished,
      e.showOnHome, e.homeTagline],
  );
  if (!result.rowCount) throw notFound("Exhibition not found.");
  const row = await db.query(`${SELECT} WHERE id = $1`, [id]);
  return NextResponse.json({ exhibition: toDto(row.rows[0]) });
});

export const PATCH = withAdmin(async (request, context) => {
  const { id } = await context.params;
  if (!/^\d+$/.test(id)) throw notFound("Exhibition not found.");
  const body = await request.json().catch(() => ({}));
  if (typeof body?.isPublished !== "boolean") throw badRequest("isPublished must be true or false.");
  const result = await db.query(
    "UPDATE exhibitions SET is_published = $2, updated_at = NOW() WHERE id = $1",
    [id, body.isPublished],
  );
  if (!result.rowCount) throw notFound("Exhibition not found.");
  return NextResponse.json({ ok: true });
});

export const DELETE = withAdmin(async (request, context) => {
  const { id } = await context.params;
  if (!/^\d+$/.test(id)) throw notFound("Exhibition not found.");
  const result = await db.query("DELETE FROM exhibitions WHERE id = $1", [id]);
  if (!result.rowCount) throw notFound("Exhibition not found.");
  return NextResponse.json({ deleted: true });
});
