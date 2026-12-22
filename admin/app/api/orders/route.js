import { NextResponse } from "next/server";
import { withAdmin } from "../../../lib/auth.js";
import db from "../../../lib/db.js";
import { likePattern, pageParams } from "../../../lib/http.js";
import { ORDER_STATUSES } from "../../../lib/catalog.js";
import { DISPLAY_COLUMNS, displayStatus } from "../../../lib/prebooking.js";

export const GET = withAdmin(async (request) => {
  const sp = request.nextUrl.searchParams;
  const { page, size, offset } = pageParams(sp);
  const where = [];
  const params = [];
  if (ORDER_STATUSES.includes(sp.get("status"))) {
    params.push(sp.get("status"));
    where.push(`o.status = $${params.length}`);
  }
  // Pre-bookings still being made or waiting for their balance.
  if (sp.get("status") === "prebooking") where.push("o.is_prebooking AND o.status = 'confirmed'");
  if (sp.get("q")) {
    params.push(likePattern(sp.get("q")));
    const n = params.length;
    where.push(`(o.reference ILIKE $${n} OR o.contact_name ILIKE $${n} OR o.contact_email ILIKE $${n} OR o.contact_phone ILIKE $${n})`);
  }
  const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";

  const [rows, count, byStatus, prebookings] = await Promise.all([
    db.query(
      `SELECT o.reference, o.contact_name, o.contact_email, o.placed_at, o.total, o.payment_method,
              ${DISPLAY_COLUMNS},
              (SELECT COALESCE(SUM(quantity), 0) FROM order_items WHERE order_id = o.id)::int AS item_count
       FROM orders o ${whereSql}
       ORDER BY o.placed_at DESC
       LIMIT ${size} OFFSET ${offset}`,
      params,
    ),
    db.query(`SELECT COUNT(*)::int AS n FROM orders o ${whereSql}`, params),
    db.query(`SELECT status, COUNT(*)::int AS n FROM orders GROUP BY status`),
    db.query(`SELECT COUNT(*)::int AS n FROM orders WHERE is_prebooking AND status = 'confirmed'`),
  ]);

  return NextResponse.json({
    page,
    size,
    total: count.rows[0].n,
    counts: Object.fromEntries(byStatus.rows.map((r) => [r.status, r.n])),
    prebookings: prebookings.rows[0].n,
    orders: rows.rows.map((o) => ({
      id: o.reference,
      customer: o.contact_name,
      email: o.contact_email,
      placedAt: o.placed_at,
      total: Number(o.total),
      status: displayStatus(o),
      balanceDue: o.payment_status === "advance_paid" ? Number(o.balance_amount) : 0,
      paymentMethod: o.payment_method,
      paymentStatus: o.payment_status,
      itemCount: o.item_count,
    })),
  });
});
