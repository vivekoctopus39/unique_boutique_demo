import { NextResponse } from "next/server";
import { withAdmin } from "../../../../lib/auth.js";
import db from "../../../../lib/db.js";
import { notFound } from "../../../../lib/http.js";
import { displayStatus, packingBlocker } from "../../../../lib/prebooking.js";

export const GET = withAdmin(async (request, context) => {
  const { reference } = await context.params;
  const ref = String(reference).trim().toUpperCase();
  const result = await db.query("SELECT * FROM orders WHERE reference = $1", [ref]);
  const order = result.rows[0];
  if (!order) throw notFound("Order not found.");

  const [items, events] = await Promise.all([
    db.query(
      `SELECT product_id, title, size_label, unit_price, quantity, image_url, tailor_fit
       FROM order_items WHERE order_id = $1 ORDER BY id`,
      [order.id],
    ),
    db.query(
      `SELECT status, label, description, occurred_at
       FROM order_tracking_events WHERE order_id = $1 ORDER BY occurred_at, id`,
      [order.id],
    ),
  ]);

  return NextResponse.json({
    order: {
      id: order.reference,
      status: order.status,
      displayStatus: displayStatus(order),
      customerId: String(order.customer_id),
      contact: { name: order.contact_name, email: order.contact_email, phone: order.contact_phone },
      shipping: {
        line1: order.ship_line1,
        line2: order.ship_line2,
        city: order.ship_city,
        state: order.ship_state,
        postalCode: order.ship_postal_code,
        country: order.ship_country,
      },
      subtotal: Number(order.subtotal),
      shippingFee: Number(order.shipping_fee),
      total: Number(order.total),
      payment: {
        method: order.payment_method,
        status: order.payment_status,
        razorpayOrderId: order.razorpay_order_id,
        razorpayPaymentId: order.razorpay_payment_id,
        paidAt: order.paid_at,
      },
      prebooking: order.is_prebooking
        ? {
            stage: order.prebook_stage,
            promisedDelivery: order.prebook_delivery,
            advance: Number(order.advance_amount),
            balance: Number(order.balance_amount),
            balancePaymentId: order.balance_razorpay_payment_id,
            balancePaidAt: order.balance_paid_at,
            packingBlocker: packingBlocker(order),
          }
        : null,
      courier: order.courier,
      awb: order.awb,
      estimatedDelivery: order.estimated_delivery,
      placedAt: order.placed_at,
      items: items.rows.map((i) => ({
        productId: i.product_id,
        title: i.title,
        size: i.size_label,
        unitPrice: Number(i.unit_price),
        quantity: i.quantity,
        image: i.image_url,
        // Custom Tailor-Fit: the approved measurements, frozen when the order was placed.
        tailorFit: i.tailor_fit ?? null,
      })),
      events: events.rows.map((e) => ({
        status: e.status,
        label: e.label,
        description: e.description,
        occurredAt: e.occurred_at,
      })),
    },
  });
});
