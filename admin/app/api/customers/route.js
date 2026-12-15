import { NextResponse } from "next/server";
import { withAdmin } from "../../../lib/auth.js";
import db from "../../../lib/db.js";
import { likePattern, pageParams } from "../../../lib/http.js";

const toDto = (c) => ({
  id: String(c.id),
  name: c.full_name,
  email: c.email,
  phone: c.phone,
  gender: c.gender,
  preferredSize: c.preferred_size,
  role: c.role,
  isActive: c.is_active,
  createdAt: c.created_at,
  orderCount: c.order_count ?? 0,
  totalSpent: Number(c.total_spent ?? 0),
});

const STATS = `
  (SELECT COUNT(*) FROM orders o WHERE o.customer_id = c.id)::int AS order_count,
  (SELECT COALESCE(SUM(total), 0) FROM orders o WHERE o.customer_id = c.id AND o.status <> 'cancelled') AS total_spent`;

export const GET = withAdmin(async (request) => {
  const sp = request.nextUrl.searchParams;
  const { page, size, offset } = pageParams(sp);
  const where = [];
  const params = [];
  if (sp.get("q")) {
    params.push(likePattern(sp.get("q")));
    const n = params.length;
    where.push(`(c.full_name ILIKE $${n} OR c.email::text ILIKE $${n} OR c.phone ILIKE $${n})`);
  }
  if (sp.get("status") === "active") where.push("c.is_active");
  if (sp.get("status") === "inactive") where.push("NOT c.is_active");
  const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";

  const [rows, count] = await Promise.all([
    db.query(
      `SELECT c.id, c.full_name, c.email, c.phone, c.gender, c.preferred_size, c.role, c.is_active, c.created_at, ${STATS}
       FROM customers c ${whereSql}
       ORDER BY c.created_at DESC
       LIMIT ${size} OFFSET ${offset}`,
      params,
    ),
    db.query(`SELECT COUNT(*)::int AS n FROM customers c ${whereSql}`, params),
  ]);

  return NextResponse.json({ page, size, total: count.rows[0].n, customers: rows.rows.map(toDto) });
});
