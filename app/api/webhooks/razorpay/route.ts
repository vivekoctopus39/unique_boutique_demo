import { NextResponse } from "next/server";
import { isValidWebhookSignature } from "@/lib/razorpay";
import { findOrderByRazorpayId, markBalancePaid, markOrderPaid, releasePendingOrder } from "@/lib/payments";

export const dynamic = "force-dynamic";

/**
 * POST /api/webhooks/razorpay
 * Razorpay's server-to-server backstop. If a customer pays but closes the tab
 * before the browser verifies, this still confirms the order; a failed payment
 * frees the reserved stock. Configure the same events in the Razorpay dashboard
 * (payment.captured, order.paid, payment.failed) with RAZORPAY_WEBHOOK_SECRET.
 *
 * Always answers 200 on a valid signature so Razorpay stops retrying, even when
 * there's nothing to do; only a bad signature is rejected.
 */
export async function POST(request: Request) {
  const raw = await request.text();
  const signature = request.headers.get("x-razorpay-signature");

  if (!isValidWebhookSignature(raw, signature)) {
    return NextResponse.json({ error: "Invalid signature." }, { status: 400 });
  }

  try {
    const event = JSON.parse(raw) as {
      event?: string;
      payload?: {
        payment?: { entity?: { id?: string; order_id?: string } };
        order?: { entity?: { id?: string } };
      };
    };

    const payment = event.payload?.payment?.entity;
    const razorpayOrderId = payment?.order_id ?? event.payload?.order?.entity?.id ?? "";
    if (!razorpayOrderId) return NextResponse.json({ ok: true });

    const order = await findOrderByRazorpayId(razorpayOrderId);
    if (!order) return NextResponse.json({ ok: true });

    if (event.event === "payment.captured" || event.event === "order.paid") {
      if (order.kind === "balance") await markBalancePaid(order.id, payment?.id ?? null);
      else await markOrderPaid(order.id, payment?.id ?? null);
    } else if (event.event === "payment.failed" && order.kind === "checkout") {
      // A failed balance payment changes nothing: the booking stands and can be paid again.
      await releasePendingOrder(order.id);
    }

    return NextResponse.json({ ok: true });
  } catch {
    // Signature was valid but something else went wrong; don't trigger retries.
    console.error("Razorpay webhook handling failed");
    return NextResponse.json({ ok: true });
  }
}
