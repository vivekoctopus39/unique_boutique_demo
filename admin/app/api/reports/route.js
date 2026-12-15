import { NextResponse } from "next/server";
import { withAdmin } from "../../../lib/auth.js";
import db from "../../../lib/db.js";
import { badRequest } from "../../../lib/http.js";

const TZ = "Asia/Kolkata";
const ISO = /^\d{4}-\d{2}-\d{2}$/;
const MAX_DAYS = 731;

function todayIST() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date());
}

const addDays = (iso, n) => {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
const daysBetween = (a, b) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000);

function validDate(value) {
  const text = String(value);
  const d = new Date(`${text}T00:00:00Z`);
  if (!ISO.test(text) || Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== text) {
    throw badRequest("Enter valid dates.");
  }
  return text;
}

function parseRange(sp) {
  const to = sp.get("to") ? validDate(sp.get("to")) : todayIST();
  const from = sp.get("from") ? validDate(sp.get("from")) : addDays(to, -29);
  const days = daysBetween(from, to) + 1;
  if (days < 1) throw badRequest("The start date must be on or before the end date.");
  if (days > MAX_DAYS) throw badRequest("Pick a range of two years or less.");
  const grain = days <= 31 ? "day" : days <= 183 ? "week" : "month";
  return { from, to, days, grain, prevFrom: addDays(from, -days), prevTo: addDays(from, -1) };
}

const IN_RANGE = `o.placed_at >= ($1::date)::timestamp AT TIME ZONE '${TZ}'
              AND o.placed_at <  ($2::date + 1)::timestamp AT TIME ZONE '${TZ}'`;

async function summary(from, to) {
  const { rows } = await db.query(
    `SELECT COUNT(*) FILTER (WHERE o.status NOT IN ('cancelled', 'pending_payment'))::int AS orders,
            COUNT(*) FILTER (WHERE o.status = 'cancelled')::int AS cancelled,
            COALESCE(SUM(o.total) FILTER (WHERE o.status NOT IN ('cancelled', 'pending_payment')), 0) AS revenue,
            COALESCE(SUM(o.shipping_fee) FILTER (WHERE o.status NOT IN ('cancelled', 'pending_payment')), 0) AS shipping,
            COALESCE((SELECT SUM(i.quantity) FROM order_items i JOIN orders o ON o.id = i.order_id
                      WHERE o.status NOT IN ('cancelled', 'pending_payment') AND ${IN_RANGE}), 0)::int AS items,
            COUNT(DISTINCT o.customer_id) FILTER (WHERE o.status NOT IN ('cancelled', 'pending_payment'))::int AS buyers,
            (SELECT COUNT(*) FROM customers c
              WHERE c.created_at >= ($1::date)::timestamp AT TIME ZONE '${TZ}'
                AND c.created_at <  ($2::date + 1)::timestamp AT TIME ZONE '${TZ}')::int AS new_customers
     FROM orders o
     WHERE ${IN_RANGE}`,
    [from, to],
  );
  const r = rows[0];
  const revenue = Number(r.revenue);
  return {
    revenue,
    orders: r.orders,
    averageOrder: r.orders ? Math.round(revenue / r.orders) : 0,
    items: r.items,
    cancelled: r.cancelled,
    shipping: Number(r.shipping),
    buyers: r.buyers,
    newCustomers: r.new_customers,
  };
}

export const GET = withAdmin(async (request) => {
  const sp = request.nextUrl.searchParams;
  const range = parseRange(sp);
  const { from, to, grain } = range;

  const [current, previous, series, statuses, categories, products, customers, states] = await Promise.all([
    summary(from, to),
    summary(range.prevFrom, range.prevTo),
    db.query(
      `WITH buckets AS (
         SELECT generate_series(date_trunc($3, $1::date), date_trunc($3, $2::date), ('1 ' || $3)::interval)::date AS bucket
       ), sales AS (
         SELECT date_trunc($3, (o.placed_at AT TIME ZONE '${TZ}'))::date AS bucket,
                COUNT(*)::int AS orders, SUM(o.total) AS revenue
         FROM orders o
         WHERE o.status NOT IN ('cancelled', 'pending_payment') AND ${IN_RANGE}
         GROUP BY 1
       )
       SELECT to_char(b.bucket, 'YYYY-MM-DD') AS bucket,
              COALESCE(s.orders, 0) AS orders, COALESCE(s.revenue, 0) AS revenue
       FROM buckets b LEFT JOIN sales s USING (bucket)
       ORDER BY b.bucket`,
      [from, to, grain],
    ),
    db.query(
      `SELECT o.status, COUNT(*)::int AS orders, COALESCE(SUM(o.total), 0) AS value
       FROM orders o WHERE ${IN_RANGE} AND o.status <> 'pending_payment' GROUP BY o.status`,
      [from, to],
    ),
    db.query(
      `SELECT COALESCE(p.category, 'other') AS category,
              SUM(i.quantity)::int AS units, SUM(i.unit_price * i.quantity) AS revenue
       FROM order_items i
       JOIN orders o ON o.id = i.order_id
       LEFT JOIN products p ON p.id = i.product_id
       WHERE o.status NOT IN ('cancelled', 'pending_payment') AND ${IN_RANGE}
       GROUP BY 1 ORDER BY revenue DESC`,
      [from, to],
    ),
    db.query(
      `SELECT i.product_id, MAX(i.title) AS title, MAX(COALESCE(p.image_url, i.image_url)) AS image,
              p.category, (p.id IS NOT NULL) AS still_exists,
              SUM(i.quantity)::int AS units, SUM(i.unit_price * i.quantity) AS revenue
       FROM order_items i
       JOIN orders o ON o.id = i.order_id
       LEFT JOIN products p ON p.id = i.product_id
       WHERE o.status NOT IN ('cancelled', 'pending_payment') AND ${IN_RANGE}
       GROUP BY i.product_id, p.id, p.category
       ORDER BY revenue DESC, units DESC
       LIMIT 10`,
      [from, to],
    ),
    db.query(
      `SELECT c.id, c.full_name, c.email, COUNT(*)::int AS orders, SUM(o.total) AS spent, MAX(o.placed_at) AS last_order
       FROM orders o JOIN customers c ON c.id = o.customer_id
       WHERE o.status NOT IN ('cancelled', 'pending_payment') AND ${IN_RANGE}
       GROUP BY c.id
       ORDER BY spent DESC
       LIMIT 10`,
      [from, to],
    ),
    db.query(
      `SELECT initcap(lower(trim(o.ship_state))) AS state, COUNT(*)::int AS orders, SUM(o.total) AS revenue
       FROM orders o
       WHERE o.status NOT IN ('cancelled', 'pending_payment') AND ${IN_RANGE}
       GROUP BY 1 ORDER BY revenue DESC
       LIMIT 10`,
      [from, to],
    ),
  ]);

  return NextResponse.json({
    range: { from, to, days: range.days, grain, previous: { from: range.prevFrom, to: range.prevTo } },
    summary: current,
    previous,
    series: series.rows.map((r) => ({ bucket: r.bucket, orders: Number(r.orders), revenue: Number(r.revenue) })),
    statuses: statuses.rows.map((r) => ({ status: r.status, orders: r.orders, value: Number(r.value) })),
    categories: categories.rows.map((r) => ({ category: r.category, units: r.units, revenue: Number(r.revenue) })),
    topProducts: products.rows.map((r) => ({
      id: r.product_id,
      title: r.title,
      image: r.image,
      category: r.category,
      exists: r.still_exists,
      units: r.units,
      revenue: Number(r.revenue),
    })),
    topCustomers: customers.rows.map((r) => ({
      id: String(r.id),
      name: r.full_name,
      email: r.email,
      orders: r.orders,
      spent: Number(r.spent),
      lastOrder: r.last_order,
    })),
    states: states.rows.map((r) => ({ state: r.state, orders: r.orders, revenue: Number(r.revenue) })),
  });
});
