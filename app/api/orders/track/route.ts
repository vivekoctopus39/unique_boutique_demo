import { NextResponse } from "next/server";
import db from "@/lib/db";
import { getCurrentCustomer } from "@/lib/session";
import {
  ORDER_REFERENCE_PATTERN,
  buildTrackedOrder,
  findOrderByReference,
  normalizePhone,
  normalizeReference,
} from "@/lib/orders";

export const dynamic = "force-dynamic";

const notFound = () => NextResponse.json(
  { error: "We couldn't find an order with those details." },
  { status: 404 },
);

/**
 * GET /api/orders/track?orderId=UB-...&contact=email-or-phone
 * The owner can track with just the order ID when logged in; anyone else must
 * supply the email or phone used on the order.
 */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const reference = normalizeReference(params.get("orderId"));
  const contact = (params.get("contact") ?? "").trim();

  if (!ORDER_REFERENCE_PATTERN.test(reference)) {
    return NextResponse.json({ error: "Enter a valid order ID, e.g. UB-261212-K7Q2XM." }, { status: 400 });
  }

  try {
    const order = await findOrderByReference(db, reference);
    // An online order awaiting payment isn't a placed order yet.
    if (!order || order.status === "pending_payment") return notFound();

    const customer = await getCurrentCustomer();
    const isOwner = customer !== null && customer.id === String(order.customer_id);

    if (!isOwner) {
      if (!contact) {
        return NextResponse.json(
          { error: "Enter the email or mobile number used for this order." },
          { status: 400 },
        );
      }
      const emailMatches = contact.toLowerCase() === order.contact_email.toLowerCase();
      const phoneDigits = (v: string) => normalizePhone(v).replace(/^\+?91(?=\d{10}$)/, "");
      const phoneMatches = phoneDigits(contact) === phoneDigits(order.contact_phone);
      if (!emailMatches && !phoneMatches) return notFound();
    }

    return NextResponse.json({ order: await buildTrackedOrder(db, order) });
  } catch {
    console.error("Order tracking failed");
    return NextResponse.json({ error: "Unable to track this order right now." }, { status: 500 });
  }
}
