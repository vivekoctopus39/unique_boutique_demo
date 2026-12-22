import { NextResponse } from "next/server";
import { withAdmin } from "../../../lib/auth.js";
import db from "../../../lib/db.js";
import { badRequest, str } from "../../../lib/http.js";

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

export const GET = withAdmin(async (request) => {
  const sp = request.nextUrl.searchParams;
  const result = await db.query(`${SELECT} ORDER BY start_date DESC, id DESC`);
  const all = result.rows.map(toDto);
  const counts = {
    all: all.length,
    upcoming: all.filter((e) => e.status === "upcoming").length,
    live: all.filter((e) => e.status === "live").length,
    past: all.filter((e) => e.status === "past").length,
    hidden: all.filter((e) => !e.isPublished).length,
  };
  const status = sp.get("status");
  const exhibitions =
    status === "hidden" ? all.filter((e) => !e.isPublished)
      : ["upcoming", "live", "past"].includes(status) ? all.filter((e) => e.status === status)
      : all;
  if (status === "upcoming" || status === "live") exhibitions.reverse();
  return NextResponse.json({ counts, exhibitions });
});

export const POST = withAdmin(async (request) => {
  const body = await request.json().catch(() => ({}));
  const e = parse(body);
  const inserted = await db.query(
    `INSERT INTO exhibitions (city, state, venue, area, start_date, end_date, timing, image_url, is_published,
                              show_on_home, home_tagline)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11) RETURNING id`,
    [e.city, e.state, e.venue, e.area, e.startDate, e.endDate, e.timing, e.imageUrl, e.isPublished,
      e.showOnHome, e.homeTagline],
  );
  const row = await db.query(`${SELECT} WHERE id = $1`, [inserted.rows[0].id]);
  return NextResponse.json({ exhibition: toDto(row.rows[0]) }, { status: 201 });
});
