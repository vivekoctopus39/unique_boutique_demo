import { NextResponse } from "next/server";
import db from "@/lib/db";
import { getCurrentCustomer } from "@/lib/session";
import { TAILOR_FIT_REFERENCE, parseTailorFitBody } from "@/lib/tailor-fit-server";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ reference: string }> };

/**
 * PUT — the customer corrects a request the boutique sent back ("Changes needed"),
 * or edits one still under review. It goes (back) to review.
 */
export async function PUT(request: Request, { params }: Params) {
  const customer = await getCurrentCustomer();
  if (!customer) return NextResponse.json({ error: "Please log in." }, { status: 401 });
  const reference = (await params).reference.toUpperCase();
  if (!TAILOR_FIT_REFERENCE.test(reference)) return NextResponse.json({ error: "Request not found." }, { status: 404 });

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  const parsed = parseTailorFitBody(body);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });
  const { unit, measurements, instructions, delivery } = parsed.value;

  try {
    const result = await db.query(
      `UPDATE tailor_fit_requests SET
         unit = $3, measurements = $4::jsonb, instructions = $5, contact_name = $6, contact_phone = $7,
         contact_email = $8, ship_line1 = $9, ship_line2 = $10, ship_landmark = $11, ship_city = $12,
         ship_state = $13, ship_postal_code = $14, status = 'pending', updated_at = NOW()
       WHERE reference = $1 AND customer_id = $2 AND status IN ('pending', 'changes_requested')`,
      [reference, customer.id, unit, JSON.stringify(measurements), instructions, delivery.name, delivery.phone,
        delivery.email, delivery.line1, delivery.line2, delivery.landmark, delivery.city, delivery.state, delivery.postalCode],
    );
    if (!result.rowCount) {
      return NextResponse.json({ error: "This request can't be changed any more. Please send a new one." }, { status: 409 });
    }
    return NextResponse.json({ ok: true });
  } catch {
    console.error("Updating a tailor-fit request failed");
    return NextResponse.json({ error: "Could not save your changes. Please try again." }, { status: 500 });
  }
}

/** DELETE — the customer withdraws a request that hasn't been ordered yet. */
export async function DELETE(_request: Request, { params }: Params) {
  const customer = await getCurrentCustomer();
  if (!customer) return NextResponse.json({ error: "Please log in." }, { status: 401 });
  const reference = (await params).reference.toUpperCase();
  if (!TAILOR_FIT_REFERENCE.test(reference)) return NextResponse.json({ error: "Request not found." }, { status: 404 });
  try {
    const result = await db.query(
      `UPDATE tailor_fit_requests SET status = 'cancelled', updated_at = NOW()
       WHERE reference = $1 AND customer_id = $2 AND status IN ('pending', 'changes_requested', 'approved')`,
      [reference, customer.id],
    );
    if (!result.rowCount) return NextResponse.json({ error: "This request can't be cancelled." }, { status: 409 });
    return NextResponse.json({ ok: true });
  } catch {
    console.error("Cancelling a tailor-fit request failed");
    return NextResponse.json({ error: "Could not cancel. Please try again." }, { status: 500 });
  }
}
