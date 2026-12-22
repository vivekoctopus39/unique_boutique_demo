import { NextResponse } from "next/server";
import { withAdmin } from "../../../../../lib/auth.js";
import db, { transaction } from "../../../../../lib/db.js";
import { HttpError, badRequest, notFound, str } from "../../../../../lib/http.js";
import { ORDER_STATUSES, ORDER_STAGES } from "../../../../../lib/catalog.js";
import { packingBlocker } from "../../../../../lib/prebooking.js";

export const PATCH = withAdmin(async (request, context) => {
  const { reference } = await context.params;
  const body = await request.json().catch(() => ({}));
  const status = body?.status;
  if (!ORDER_STATUSES.includes(status)) throw badRequest("Choose a valid status.");
  if (status === "pending_payment") throw badRequest("An order can't be moved back to awaiting payment.");
  const courier = str(body.courier, 100) || null;
  const awb = str(body.awb, 50) || null;
  const note = str(body.note, 300) || null;

  const result = await transaction(async (client) => {
    const ref = String(reference).trim().toUpperCase();
    const orderResult = await client.query("SELECT * FROM orders WHERE reference = $1 FOR UPDATE", [ref]);
    const order = orderResult.rows[0];
    if (!order) throw notFound("Order not found.");

    if (order.status === "cancelled") {
      throw new HttpError(409, "This order is cancelled and can no longer change.");
    }

    if (status !== "cancelled" && status !== order.status) {
      const currentIndex = ORDER_STAGES.findIndex((stage) => stage.status === order.status);
      const nextStage = ORDER_STAGES[currentIndex + 1];
      if (!nextStage || status !== nextStage.status) {
        throw new HttpError(409, "Orders must move through the delivery stages in sequence.");
      }
      const blocker = packingBlocker(order);
      if (blocker) throw new HttpError(409, blocker);
    }

    if (order.status === status && !courier && !awb && !note) {
      throw badRequest("The order already has this status.");
    }

    const stage = ORDER_STAGES.find((s) => s.status === status);
    const effectiveCourier = courier ?? order.courier;
    const description =
      note ??
      (status === "shipped" && effectiveCourier
        ? `Handed to ${effectiveCourier}${awb ?? order.awb ? ` (AWB ${awb ?? order.awb})` : ""}.`
        : (stage?.description ?? "This order has been cancelled."));

    await client.query(
      `UPDATE orders SET status = $2, courier = COALESCE($3, courier), awb = COALESCE($4, awb), updated_at = NOW()
       WHERE id = $1`,
      [order.id, status, courier, awb],
    );
    await client.query(
      `INSERT INTO order_tracking_events (order_id, status, label, description) VALUES ($1, $2, $3, $4)`,
      [order.id, status, stage?.label ?? "Cancelled", description],
    );
    if (status === "cancelled") {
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
    return { id: order.reference, status };
  });

  return NextResponse.json({ order: result });
});
