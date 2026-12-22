import { NextResponse } from "next/server";
import { withAdmin } from "../../../../../lib/auth.js";
import { transaction } from "../../../../../lib/db.js";
import { HttpError, badRequest, notFound, str } from "../../../../../lib/http.js";
import { PRODUCTION_STAGES } from "../../../../../lib/prebooking.js";

const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });

/** { stage: "in_production" | "ready", note? } — moves a pre-booking forward and tells the customer on their timeline. */
export const PATCH = withAdmin(async (request, context) => {
  const { reference } = await context.params;
  const body = await request.json().catch(() => ({}));
  const stage = body?.stage;
  if (stage !== "in_production" && stage !== "ready") throw badRequest("Choose a valid production stage.");
  const note = str(body.note, 300);

  const result = await transaction(async (client) => {
    const { rows } = await client.query("SELECT * FROM orders WHERE reference = $1 FOR UPDATE", [
      String(reference).trim().toUpperCase(),
    ]);
    const order = rows[0];
    if (!order) throw notFound("Order not found.");
    if (!order.is_prebooking) throw badRequest("This order is not a pre-booking.");
    if (order.status !== "confirmed") throw new HttpError(409, "Production can only change while the booking is confirmed.");
    if (PRODUCTION_STAGES.indexOf(stage) <= PRODUCTION_STAGES.indexOf(order.prebook_stage)) {
      throw new HttpError(409, "This pre-booking is already at or past that stage.");
    }

    await client.query("UPDATE orders SET prebook_stage = $2, updated_at = NOW() WHERE id = $1", [order.id, stage]);
    const balanceDue = order.payment_status === "advance_paid";
    const description =
      note ||
      (stage === "in_production"
        ? "Our artisans are making your piece."
        : balanceDue
          ? `Your piece is ready. Pay the balance of ${inr.format(Number(order.balance_amount))} and we will pack and ship it.`
          : "Your piece is ready and moves to packing next.");
    await client.query(
      "INSERT INTO order_tracking_events (order_id, status, label, description) VALUES ($1, $2, $3, $4)",
      [order.id, stage, stage === "ready" ? "Ready" : "In production", description],
    );
    return { id: order.reference, stage };
  });
  return NextResponse.json({ order: result });
});
