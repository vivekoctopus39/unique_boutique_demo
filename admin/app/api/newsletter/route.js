import { NextResponse } from "next/server";
import { withAdmin } from "../../../lib/auth.js";
import db from "../../../lib/db.js";
import { HttpError, badRequest, likePattern, pageParams } from "../../../lib/http.js";

function filters(sp) {
  const where = [];
  const params = [];
  if (sp.get("q")) {
    params.push(likePattern(sp.get("q")));
    where.push(`email::text ILIKE $${params.length}`);
  }
  if (sp.get("status") === "active") where.push("is_active");
  if (sp.get("status") === "unsubscribed") where.push("NOT is_active");
  return { whereSql: where.length ? `WHERE ${where.join(" AND ")}` : "", params };
}

function filtersAliased(sp, alias = "n.") {
  const where = [];
  const params = [];
  if (sp.get("q")) {
    params.push(likePattern(sp.get("q")));
    where.push(`${alias}email::text ILIKE $${params.length}`);
  }
  if (sp.get("status") === "active") where.push(`${alias}is_active`);
  if (sp.get("status") === "unsubscribed") where.push(`NOT ${alias}is_active`);
  return { whereSql: where.length ? `WHERE ${where.join(" AND ")}` : "", params };
}

const toDto = (s) => ({
  id: String(s.id),
  email: s.email,
  isActive: s.is_active,
  source: s.source,
  subscribedAt: s.subscribed_at,
  unsubscribedAt: s.unsubscribed_at,
  isCustomer: s.is_customer,
});

const SELECT = `
  SELECT n.*, EXISTS (SELECT 1 FROM customers c WHERE c.email = n.email) AS is_customer
  FROM newsletter_subscribers n`;

export const GET = withAdmin(async (request) => {
  const sp = request.nextUrl.searchParams;
  const { page, size, offset } = pageParams(sp, 25);
  const { whereSql, params } = filters(sp);
  const { whereSql: listWhere } = filtersAliased(sp);
  const [rows, count, summary] = await Promise.all([
    db.query(`${SELECT} ${listWhere} ORDER BY n.subscribed_at DESC LIMIT ${size} OFFSET ${offset}`, params),
    db.query(`SELECT COUNT(*)::int AS n FROM newsletter_subscribers ${whereSql}`, params),
    db.query(
      `SELECT COUNT(*) FILTER (WHERE is_active)::int AS active,
              COUNT(*) FILTER (WHERE NOT is_active)::int AS unsubscribed,
              COUNT(*) FILTER (WHERE is_active AND subscribed_at >= NOW() - INTERVAL '30 days')::int AS new_30d
       FROM newsletter_subscribers`,
    ),
  ]);
  return NextResponse.json({ page, size, total: count.rows[0].n, summary: summary.rows[0], subscribers: rows.rows.map(toDto) });
});

export const POST = withAdmin(async (request) => {
  const body = await request.json().catch(() => ({}));
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw badRequest("Enter a valid email address.");
  const existing = await db.query("SELECT is_active FROM newsletter_subscribers WHERE email = $1", [email]);
  if (existing.rows[0]?.is_active) throw new HttpError(409, "That email is already subscribed.");
  await db.query(
    `INSERT INTO newsletter_subscribers (email, source) VALUES ($1, 'admin')
     ON CONFLICT (email) DO UPDATE SET is_active = TRUE, unsubscribed_at = NULL, subscribed_at = NOW()`,
    [email],
  );
  return NextResponse.json({ ok: true }, { status: 201 });
});
