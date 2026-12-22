import { NextResponse } from "next/server";
import { withAdmin } from "../../../../lib/auth.js";
import db from "../../../../lib/db.js";
import { DISPLAY_COLUMNS, displayStatus } from "../../../../lib/prebooking.js";
import { HttpError, badRequest, notFound } from "../../../../lib/http.js";

const toDto = (c) => ({
  id: String(c.id),
  name: c.full_name,
  email: c.email,
  phone: c.phone,
  role: c.role,
  isActive: c.is_active,
  createdAt: c.created_at,
  orderCount: c.order_count ?? 0,
  totalSpent: Number(c.total_spent ?? 0),
});

const STATS = `
  (SELECT COUNT(*) FROM orders o WHERE o.customer_id = c.id)::int AS order_count,
  (SELECT COALESCE(SUM(total), 0) FROM orders o WHERE o.customer_id = c.id AND o.status <> 'cancelled') AS total_spent`;

export const GET = withAdmin(async (request, context) => {
  const { id } = await context.params;
  if (!/^\d+$/.test(id)) throw notFound("Customer not found.");
  const customer = await db.query(
    `SELECT c.id, c.full_name, c.email, c.phone, c.role, c.is_active, c.created_at, ${STATS}
     FROM customers c WHERE c.id = $1`,
    [id],
  );
  if (!customer.rows[0]) throw notFound("Customer not found.");
  const orders = await db.query(
    `SELECT o.reference, o.placed_at, o.total, ${DISPLAY_COLUMNS} FROM orders o
     WHERE customer_id = $1 ORDER BY placed_at DESC LIMIT 100`,
    [id],
  );
  return NextResponse.json({
    customer: toDto(customer.rows[0]),
    orders: orders.rows.map((o) => ({
      id: o.reference,
      placedAt: o.placed_at,
      total: Number(o.total),
      status: displayStatus(o),
    })),
  });
});

export const PATCH = withAdmin(async (request, context, admin) => {
  const { id } = await context.params;
  const body = await request.json().catch(() => ({}));
  if (typeof body?.isActive !== "boolean") throw badRequest("isActive must be true or false.");
  if (String(admin.id) === id) throw badRequest("You cannot deactivate your own account.");
  const result = await db.query(
    "UPDATE customers SET is_active = $2 WHERE id = $1 RETURNING id",
    [id, body.isActive],
  );
  if (!result.rowCount) throw notFound("Customer not found.");
  return NextResponse.json({ ok: true });
});

export const DELETE = withAdmin(async (request, context, admin) => {
  const { id } = await context.params;
  if (!/^\d+$/.test(id)) throw notFound("Customer not found.");
  if (String(admin.id) === id) throw badRequest("You cannot delete your own account.");
  const orders = await db.query("SELECT 1 FROM orders WHERE customer_id = $1 LIMIT 1", [id]);
  if (orders.rowCount) {
    throw new HttpError(409, "This customer has orders, so they can't be deleted. Deactivate the account instead.");
  }
  const result = await db.query("DELETE FROM customers WHERE id = $1", [id]);
  if (!result.rowCount) throw notFound("Customer not found.");
  return NextResponse.json({ deleted: true });
});
