import { timingSafeEqual } from "crypto";
import { NextResponse } from "next/server";
import db from "@/lib/db";
import {
  ORDER_STAGES,
  ORDER_STATUSES,
  findOrderByReference,
  normalizeReference,
} from "@/lib/orders";
import type { OrderStatus } from "@/types";

export const dynamic = "force-dynamic";

function isAuthorizedAdmin(request: Request): boolean {
  const expected = process.env.ADMIN_API_KEY;
  const provided = request.headers.get("x-admin-key") ?? "";
  if (!expected || expected.length < 24) return false;
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

/**
 * PATCH /api/orders/:reference/status  (header: x-admin-key)
 * body: { status, courier?, awb?, note? }
 * Staff endpoint that moves an order along and records a tracking event.
 */
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ reference: string }> },
) {
  if (!isAuthorizedAdmin(request)) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON request body." }, { status: 400 });
  }

  const status = body.status as OrderStatus;
  if (!ORDER_STATUSES.includes(status)) {
    return NextResponse.json({ error: `status must be one of: ${ORDER_STATUSES.join(", ")}` }, { status: 400 });
  }
  const courier = typeof body.courier === "string" ? body.courier.trim().slice(0, 100) : null;
  const awb = typeof body.awb === "string" ? body.awb.trim().slice(0, 50) : null;
  const note = typeof body.note === "string" ? body.note.trim().slice(0, 300) : null;

  try {
    const reference = normalizeReference((await params).reference);
    const order = await findOrderByReference(db, reference);
    if (!order) return NextResponse.json({ error: "Order not found." }, { status: 404 });

    if (
      order.is_prebooking && !["confirmed", "cancelled"].includes(status) &&
      (order.payment_status !== "paid" || order.prebook_stage !== "ready")
    ) {
      return NextResponse.json(
        { error: "This pre-booking must be ready and its balance paid before it can be packed or shipped." },
        { status: 409 },
      );
    }

    const stage = ORDER_STAGES.find((s) => s.status === status);
    const label = stage?.label ?? "Cancelled";
    const description =
      note ??
      (status === "shipped" && (courier ?? order.courier)
        ? `Handed to ${courier ?? order.courier}.`
        : (stage?.description ?? "This order has been cancelled."));

    const client = await db.connect();
    try {
      await client.query("BEGIN");
      await client.query(
        `UPDATE orders
         SET status = $2, courier = COALESCE($3, courier), awb = COALESCE($4, awb), updated_at = NOW()
         WHERE id = $1`,
        [order.id, status, courier, awb],
      );
      await client.query(
        `INSERT INTO order_tracking_events (order_id, status, label, description)
         VALUES ($1, $2, $3, $4)`,
        [order.id, status, label, description],
      );
      if (status === "cancelled" && order.status !== "cancelled") {
        // Return reserved stock to the shelf.
        await client.query(
          `UPDATE product_sizes s SET stock_qty = s.stock_qty + i.quantity
           FROM order_items i
           WHERE i.order_id = $1 AND s.product_id = i.product_id
             AND s.label = i.size_label AND s.stock_qty IS NOT NULL`,
          [order.id],
        );
        await client.query(
          `UPDATE products p SET prebook_slots_left = prebook_slots_left + i.quantity
           FROM order_items i
           WHERE i.order_id = $1 AND i.is_prebook AND p.id = i.product_id AND p.prebook_slots_left IS NOT NULL`,
          [order.id],
        );
      }
      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }

    return NextResponse.json({ order: { id: order.reference, status } });
  } catch {
    console.error("Updating order status failed");
    return NextResponse.json({ error: "Unable to update order." }, { status: 500 });
  }
}
