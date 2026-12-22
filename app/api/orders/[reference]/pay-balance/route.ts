import { NextResponse } from "next/server";
import db from "@/lib/db";
import { getCurrentCustomer } from "@/lib/session";
import { findOrderByReference, normalizeReference, prebookPayment } from "@/lib/orders";
import { createRazorpayOrder, isRazorpayConfigured, razorpayKeyId } from "@/lib/razorpay";

export const dynamic = "force-dynamic";

/**
 * POST /api/orders/:reference/pay-balance
 * Starts the second payment of a pre-booking once the admin has marked it ready. The amount
 * is the balance stored with the order. /api/orders/verify-payment (or the webhook) records it.
 */
export async function POST(_request: Request, { params }: { params: Promise<{ reference: string }> }) {
  try {
    const customer = await getCurrentCustomer();
    if (!customer) {
      return NextResponse.json({ error: "Please log in to pay the balance." }, { status: 401 });
    }

    const order = await findOrderByReference(db, normalizeReference((await params).reference));
    if (!order || String(order.customer_id) !== customer.id) {
      return NextResponse.json({ error: "Order not found." }, { status: 404 });
    }
    const prebooking = prebookPayment(order);
    if (!prebooking?.balancePayable) {
      return NextResponse.json(
        { error: prebooking?.balancePaid ? "The balance is already paid." : "There is no balance to pay on this order yet." },
        { status: 409 },
      );
    }
    if (!isRazorpayConfigured()) {
      return NextResponse.json({ error: "Online payment isn't available right now. Please contact us." }, { status: 503 });
    }

    const balancePaise = Math.round(prebooking.balance * 100);
    const current = await db.query<{ balance_razorpay_order_id: string | null; contact_name: string }>(
      `SELECT balance_razorpay_order_id, contact_name FROM orders WHERE id = $1`,
      [order.id],
    );
    // One Razorpay order per balance, reused on every attempt: Razorpay accepts a single
    // payment per order, so two open tabs can't pay the balance twice.
    let razorpayOrderId = current.rows[0].balance_razorpay_order_id;
    if (!razorpayOrderId) {
      const rzp = await createRazorpayOrder({
        amountPaise: balancePaise,
        receipt: `${order.reference}-BAL`,
        notes: { reference: order.reference, payment: "pre-booking balance" },
      });
      const saved = await db.query<{ balance_razorpay_order_id: string }>(
        `UPDATE orders SET balance_razorpay_order_id = COALESCE(balance_razorpay_order_id, $2), updated_at = NOW()
         WHERE id = $1 RETURNING balance_razorpay_order_id`,
        [order.id, rzp.id],
      );
      razorpayOrderId = saved.rows[0].balance_razorpay_order_id;
    }

    return NextResponse.json({
      order: { id: order.reference, balance: prebooking.balance },
      razorpay: { orderId: razorpayOrderId, amount: balancePaise, currency: "INR", keyId: razorpayKeyId },
      prefill: { name: current.rows[0].contact_name, email: order.contact_email, contact: order.contact_phone },
    });
  } catch {
    console.error("Starting the balance payment failed");
    return NextResponse.json({ error: "We couldn't start the payment. Please try again." }, { status: 502 });
  }
}
