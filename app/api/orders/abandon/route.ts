import { NextResponse } from "next/server";
import db from "@/lib/db";
import { getCurrentCustomer } from "@/lib/session";
import { normalizeReference } from "@/lib/orders";
import { releasePendingOrder } from "@/lib/payments";

export const dynamic = "force-dynamic";

/**
 * POST /api/orders/abandon  { orderId }
 * The browser calls this when the customer closes the Razorpay popup without
 * paying, so the reserved stock is freed at once instead of waiting for the
 * 30-minute sweep. Only the order's owner can abandon it, and only while unpaid.
 */
export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  try {
    const customer = await getCurrentCustomer();
    if (!customer) {
      return NextResponse.json({ error: "Please log in." }, { status: 401 });
    }

    const reference = normalizeReference(body.orderId);
    if (!reference) {
      return NextResponse.json({ error: "Missing order id." }, { status: 400 });
    }

    const { rows } = await db.query<{ id: string }>(
      `SELECT id FROM orders
       WHERE reference = $1 AND customer_id = $2 AND status = 'pending_payment' LIMIT 1`,
      [reference, customer.id],
    );
    if (rows[0]) await releasePendingOrder(rows[0].id);

    // Always report success: nothing to free is a fine outcome too.
    return NextResponse.json({ ok: true });
  } catch {
    console.error("Abandoning order failed");
    return NextResponse.json({ ok: true });
  }
}
