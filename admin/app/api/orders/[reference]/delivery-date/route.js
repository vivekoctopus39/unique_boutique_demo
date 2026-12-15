import { NextResponse } from "next/server";
import { withAdmin } from "../../../../../lib/auth.js";
import db from "../../../../../lib/db.js";
import { badRequest, notFound } from "../../../../../lib/http.js";

export const PATCH = withAdmin(async (request, context) => {
  const { reference } = await context.params;
  const body = await request.json().catch(() => ({}));
  const value = body?.expectedDelivery;

  let deliveryDate = null;
  if (value !== null && value !== undefined && value !== "") {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      throw badRequest("Enter a valid delivery date (YYYY-MM-DD).");
    }
    const parsed = new Date(`${value}T00:00:00.000Z`);
    if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) {
      throw badRequest("Enter a valid calendar date.");
    }
    deliveryDate = value;
  }

  const result = await db.query(
    `UPDATE orders SET estimated_delivery = $2, updated_at = NOW()
     WHERE reference = $1
     RETURNING reference, estimated_delivery`,
    [String(reference).trim().toUpperCase(), deliveryDate],
  );
  if (!result.rowCount) throw notFound("Order not found.");

  return NextResponse.json({
    order: {
      id: result.rows[0].reference,
      estimatedDelivery: result.rows[0].estimated_delivery,
    },
    message: "Expected delivery date updated successfully.",
  });
});
