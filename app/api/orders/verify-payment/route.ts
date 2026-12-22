import { NextResponse } from "next/server";
import { getCurrentCustomer } from "@/lib/session";
import { isValidPaymentSignature } from "@/lib/razorpay";
import { findOrderByRazorpayId, markBalancePaid, markOrderPaid } from "@/lib/payments";

export const dynamic = "force-dynamic";

/**
 * POST /api/orders/verify-payment
 * Called by the browser right after a successful Razorpay payment. Confirms the
 * order only if Razorpay's signature checks out against our secret key.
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

    const razorpayOrderId = typeof body.razorpay_order_id === "string" ? body.razorpay_order_id : "";
    const razorpayPaymentId = typeof body.razorpay_payment_id === "string" ? body.razorpay_payment_id : "";
    const signature = typeof body.razorpay_signature === "string" ? body.razorpay_signature : "";
    if (!razorpayOrderId || !razorpayPaymentId || !signature) {
      return NextResponse.json({ error: "Missing payment details." }, { status: 400 });
    }

    const order = await findOrderByRazorpayId(razorpayOrderId);
    if (!order || String(order.customer_id) !== customer.id) {
      return NextResponse.json({ error: "We couldn't match this payment to your order." }, { status: 404 });
    }

    if (!isValidPaymentSignature({ razorpayOrderId, razorpayPaymentId, signature })) {
      // Someone replayed or tampered with the response; leave the order unpaid.
      return NextResponse.json({ error: "Payment could not be verified." }, { status: 400 });
    }

    // Both are idempotent, so a webhook that already recorded this is fine.
    if (order.kind === "balance") await markBalancePaid(order.id, razorpayPaymentId);
    else await markOrderPaid(order.id, razorpayPaymentId);

    return NextResponse.json({ order: { id: order.reference, total: Number(order.total) } });
  } catch {
    console.error("Payment verification failed");
    return NextResponse.json({ error: "Unable to verify payment right now." }, { status: 500 });
  }
}
