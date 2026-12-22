import { NextResponse } from "next/server";
import { withAdmin } from "../../../lib/auth.js";
import db from "../../../lib/db.js";
import { DISPLAY_COLUMNS, displayStatus } from "../../../lib/prebooking.js";

export const GET = withAdmin(async (request) => {
  const sp = request.nextUrl.searchParams;
  const days = [7, 30, 90, 365].includes(Number(sp.get("days"))) ? Number(sp.get("days")) : 30;

  const [top, orders, customers, pending, stats, subscribers] = await Promise.all([
    db.query(
      `SELECT p.id, p.title, p.price, p.mrp, p.image_url, p.badge, p.on_sale, p.is_new_arrival,
              COALESCE(SUM(i.quantity) FILTER (
                WHERE o.status NOT IN ('cancelled', 'pending_payment') AND o.placed_at >= NOW() - make_interval(days => $1)
              ), 0)::int AS sold
       FROM products p
       LEFT JOIN order_items i ON i.product_id = p.id
       LEFT JOIN orders o ON o.id = i.order_id
       WHERE p.is_published
       GROUP BY p.id
       ORDER BY sold DESC, p.created_at DESC
       LIMIT 6`,
      [days],
    ),
    db.query(
      `SELECT o.reference, o.contact_name, o.placed_at, o.total, ${DISPLAY_COLUMNS}
       FROM orders o WHERE status <> 'pending_payment' ORDER BY placed_at DESC LIMIT 5`,
    ),
    db.query(
      `SELECT id, full_name, email, phone, is_active, role
       FROM customers ORDER BY created_at DESC LIMIT 5`,
    ),
    db.query(`SELECT COUNT(*)::int AS n FROM orders WHERE status = 'confirmed'`),
    db.query(
      `SELECT COUNT(*) FILTER (WHERE status <> 'pending_payment')::int AS orders,
              COALESCE(SUM(total) FILTER (WHERE status NOT IN ('cancelled', 'pending_payment')), 0) AS revenue
       FROM orders WHERE placed_at >= NOW() - make_interval(days => $1)`,
      [days],
    ),
    db.query(
      `SELECT COUNT(*) FILTER (WHERE is_active)::int AS active,
              COUNT(*) FILTER (WHERE is_active AND subscribed_at >= NOW() - make_interval(days => $1))::int AS recent
       FROM newsletter_subscribers`,
      [days],
    ),
  ]);

  return NextResponse.json({
    days,
    stats: { orders: stats.rows[0].orders, revenue: Number(stats.rows[0].revenue) },
    pendingOrders: pending.rows[0].n,
    subscribers: subscribers.rows[0],
    topProducts: top.rows.map((p) => ({
      id: p.id,
      title: p.title,
      price: Number(p.price),
      mrp: p.mrp === null ? null : Number(p.mrp),
      image: p.image_url,
      badge: p.badge ?? (p.on_sale ? "On Sale" : p.is_new_arrival ? "New" : null),
      sold: p.sold,
    })),
    recentOrders: orders.rows.map((o) => ({
      id: o.reference,
      customer: o.contact_name,
      placedAt: o.placed_at,
      total: Number(o.total),
      status: displayStatus(o),
    })),
    recentCustomers: customers.rows.map((c) => ({
      id: String(c.id),
      name: c.full_name,
      email: c.email,
      phone: c.phone,
      isActive: c.is_active,
      role: c.role,
    })),
  });
});
