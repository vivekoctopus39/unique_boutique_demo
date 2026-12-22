import { NextResponse } from "next/server";
import db from "@/lib/db";
import { getCurrentCustomer } from "@/lib/session";
import { getProductsByIds } from "@/lib/catalog";
import {
  SELECT_TAILOR_FIT,
  generateTailorFitReference,
  parseTailorFitBody,
  toTailorFitRequest,
  type TailorFitRow,
} from "@/lib/tailor-fit-server";

export const dynamic = "force-dynamic";

/** Requests still waiting on the boutique; capped so one account can't flood the review queue. */
const MAX_OPEN_REQUESTS = 10;

/**
 * GET — the logged-in customer's tailor-fit requests, newest first. Approved ones
 * come with the product, so the browser can put them in the bag.
 */
export async function GET() {
  const customer = await getCurrentCustomer();
  if (!customer) return NextResponse.json({ error: "Please log in to see your tailor-fit requests." }, { status: 401 });
  try {
    const result = await db.query<TailorFitRow>(
      `${SELECT_TAILOR_FIT} WHERE t.customer_id = $1 ORDER BY t.created_at DESC LIMIT 50`,
      [customer.id],
    );
    const requests = result.rows.map(toTailorFitRequest);
    const approvedIds = [...new Set(requests.filter((r) => r.status === "approved" && r.productId).map((r) => r.productId!))];
    const products = await getProductsByIds(approvedIds);
    return NextResponse.json({ requests, products });
  } catch {
    console.error("Listing tailor-fit requests failed");
    return NextResponse.json({ error: "Unable to load your requests." }, { status: 500 });
  }
}

/** POST — sends a new Custom Tailor-Fit request for review. No order or payment is created. */
export async function POST(request: Request) {
  const customer = await getCurrentCustomer();
  if (!customer) return NextResponse.json({ error: "Please log in to request a custom tailor-fit." }, { status: 401 });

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
    const productId = typeof body.productId === "string" ? body.productId : "";
    const product = await db.query<{
      id: string; title: string; image_url: string; price: string; offers_tailor_fit: boolean;
    }>(
      "SELECT id, title, image_url, price, offers_tailor_fit FROM products WHERE id = $1 AND is_published",
      [productId],
    );
    if (!product.rows[0]) return NextResponse.json({ error: "This product is no longer available." }, { status: 400 });
    // Switched on or off per product in the admin product form.
    if (!product.rows[0].offers_tailor_fit) {
      return NextResponse.json({ error: "Custom Tailor-Fit isn't available for this product." }, { status: 400 });
    }

    const open = await db.query<{ n: number }>(
      "SELECT COUNT(*)::int AS n FROM tailor_fit_requests WHERE customer_id = $1 AND status IN ('pending', 'changes_requested')",
      [customer.id],
    );
    if (open.rows[0].n >= MAX_OPEN_REQUESTS) {
      return NextResponse.json(
        { error: "You have several requests under review already. Please wait for those, or contact us." },
        { status: 429 },
      );
    }

    const p = product.rows[0];
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const reference = generateTailorFitReference();
      try {
        await db.query(
          `INSERT INTO tailor_fit_requests
             (reference, customer_id, product_id, product_title, product_image, base_price,
              unit, measurements, instructions, contact_name, contact_phone, contact_email,
              ship_line1, ship_line2, ship_landmark, ship_city, ship_state, ship_postal_code)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8::jsonb, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18)`,
          [reference, customer.id, p.id, p.title, p.image_url, p.price,
            unit, JSON.stringify(measurements), instructions, delivery.name, delivery.phone, delivery.email,
            delivery.line1, delivery.line2, delivery.landmark, delivery.city, delivery.state, delivery.postalCode],
        );
        return NextResponse.json({ request: { reference } }, { status: 201 });
      } catch (error) {
        const collision = (error as { code?: string })?.code === "23505";
        if (!collision) throw error;
      }
    }
    return NextResponse.json({ error: "Could not send your request. Please try again." }, { status: 500 });
  } catch {
    console.error("Creating a tailor-fit request failed");
    return NextResponse.json({ error: "Could not send your request. Please try again." }, { status: 500 });
  }
}
