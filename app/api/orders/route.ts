import { NextResponse } from "next/server";
import db from "@/lib/db";
import { getCurrentCustomer } from "@/lib/session";
import { prebookAdvance, prebookSplit, shippingFeeFor, unitPriceFor, withFestivalDiscount } from "@/lib/pricing";
import { FESTIVAL_DISCOUNT_SQL } from "@/lib/festival";
import { getStoreSettings } from "@/lib/settings";
import {
  ORDER_STAGES,
  PREBOOK_COLUMNS,
  generateOrderReference,
  normalizePhone,
  prebookPayment,
} from "@/lib/orders";
import { createRazorpayOrder, isRazorpayConfigured, razorpayKeyId } from "@/lib/razorpay";
import { releasePendingOrder, sweepExpiredPendingOrders } from "@/lib/payments";
import { tailorFitSizeLabel } from "@/lib/tailor-fit";

export const dynamic = "force-dynamic";

const MAX_LINES = 20;
const MAX_QTY_PER_LINE = 10;

type LineInput = { productId: string; size: string; quantity: number };

/** An approved Custom Tailor-Fit request being checked out (one piece, approved price). */
type TailorFitLine = {
  requestId: string;
  reference: string;
  price: number;
  snapshot: { reference: string; unit: string; measurements: unknown; instructions: string };
};

/** Thrown inside the transaction when an approved tailor-fit request was used or withdrawn meanwhile. */
class TailorFitUnavailableError extends Error {}

type CatalogRow = {
  id: string;
  title: string;
  price: string;
  mrp: string | null;
  image_url: string;
  /** Booking amount per piece; null when the product is not a pre-booking piece. */
  prebook_deposit: string | null;
  prebook_delivery: string | null;
  sizes: string[];
  size_prices: Record<string, string> | null;
  festival_discount: string | null;
};

/** Thrown inside the transaction when stock runs out between bag and checkout. */
class OutOfStockError extends Error {}

function text(value: unknown, max: number): string {
  return typeof value === "string" ? value.trim().replace(/\s+/g, " ").slice(0, max) : "";
}

/** Lists the logged-in customer's orders, newest first. */
export async function GET() {
  try {
    const customer = await getCurrentCustomer();
    if (!customer) {
      return NextResponse.json({ error: "Please log in to view your orders." }, { status: 401 });
    }

    const result = await db.query(
      `SELECT o.reference, o.status, o.total, o.placed_at, ${PREBOOK_COLUMNS},
              COALESCE(SUM(i.quantity), 0)::int AS item_count
       FROM orders o
       LEFT JOIN order_items i ON i.order_id = o.id
       WHERE o.customer_id = $1 AND o.status <> 'pending_payment'
       GROUP BY o.id
       ORDER BY o.placed_at DESC
       LIMIT 50`,
      [customer.id],
    );

    const fmt = new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      day: "2-digit",
      month: "short",
      year: "numeric",
    });

    return NextResponse.json({
      orders: result.rows.map((row) => ({
        id: row.reference,
        status: row.status,
        placedOn: fmt.format(row.placed_at),
        total: Number(row.total),
        itemCount: row.item_count,
        prebooking: prebookPayment(row),
      })),
    });
  } catch {
    console.error("Listing orders failed");
    return NextResponse.json({ error: "Unable to load orders." }, { status: 500 });
  }
}

/** Places an order for the logged-in customer and returns its unique order ID. */
export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON request body." }, { status: 400 });
  }

  try {
    const customer = await getCurrentCustomer();
    if (!customer) {
      return NextResponse.json({ error: "Please log in to place an order." }, { status: 401 });
    }

    // Free stock held by online checkouts that were never paid, so it's bookable again.
    await sweepExpiredPendingOrders();

    // ---- Validate cart lines. Prices always come from the catalogue, never the client.
    const rawItems = Array.isArray(body.items) ? body.items : [];
    if (rawItems.length === 0 || rawItems.length > MAX_LINES) {
      return NextResponse.json({ error: "Your bag is empty or too large." }, { status: 400 });
    }

    const requestedIds = (rawItems as Record<string, unknown>[])
      .map((raw) => (typeof raw?.productId === "string" ? raw.productId : ""))
      .filter(Boolean);
    const catalog = await db.query<CatalogRow>(
      `SELECT p.id, p.title, p.price, p.mrp, p.image_url, p.prebook_deposit, p.prebook_delivery,
              ARRAY(SELECT s.label FROM product_sizes s WHERE s.product_id = p.id) AS sizes,
              (SELECT json_object_agg(s.label, s.price) FROM product_sizes s
                WHERE s.product_id = p.id AND s.price IS NOT NULL) AS size_prices,
              ${FESTIVAL_DISCOUNT_SQL} AS festival_discount
       FROM products p
       WHERE p.id = ANY($1::text[]) AND p.is_published
         AND NOT EXISTS (SELECT 1 FROM categories c WHERE c.slug = p.category AND NOT c.is_visible)`,
      [requestedIds],
    );
    const productsById = new Map(
      catalog.rows.map((row) => [
        row.id,
        withFestivalDiscount(
          {
            ...row,
            price: Number(row.price),
            // The festival discount comes off the actual price when one is set.
            mrp: row.mrp === null ? null : Number(row.mrp),
            image: row.image_url,
            sizePrices: row.size_prices
              ? Object.fromEntries(Object.entries(row.size_prices).map(([label, value]) => [label, Number(value)]))
              : null,
          },
          row.festival_discount === null ? null : Number(row.festival_discount),
        ),
      ]),
    );

    // Approved Custom Tailor-Fit requests in the bag: they must belong to this customer,
    // match the product and still be waiting to be ordered. Price = the approved price.
    const tailorRefs = (rawItems as Record<string, unknown>[])
      .map((raw) => (typeof raw?.tailorFitReference === "string" ? raw.tailorFitReference.toUpperCase() : ""))
      .filter(Boolean);
    const approved = tailorRefs.length
      ? await db.query<{
          id: string; reference: string; product_id: string; approved_price: string;
          unit: string; measurements: unknown; instructions: string;
        }>(
          `SELECT id, reference, product_id, approved_price, unit, measurements, instructions
           FROM tailor_fit_requests
           WHERE reference = ANY($1::text[]) AND customer_id = $2 AND status = 'approved'`,
          [tailorRefs, customer.id],
        )
      : { rows: [] };
    const approvedByRef = new Map(approved.rows.map((r) => [r.reference, r]));

    const lines: (LineInput & {
      title: string; unitPrice: number; image: string; isPrebook: boolean;
      /** Advance per piece; the full price on lines that are not pre-bookings. */
      unitAdvance: number; tailorFit: TailorFitLine | null;
    })[] = [];
    for (const raw of rawItems as Record<string, unknown>[]) {
      const productId = typeof raw?.productId === "string" ? raw.productId : "";
      const size = typeof raw?.size === "string" ? raw.size : "";
      const quantity = Number(raw?.quantity);
      const product = productsById.get(productId);

      if (!product) {
        return NextResponse.json({ error: "An item in your bag is no longer available." }, { status: 400 });
      }

      const tailorRef = typeof raw?.tailorFitReference === "string" ? raw.tailorFitReference.toUpperCase() : "";
      if (tailorRef) {
        const req = approvedByRef.get(tailorRef);
        if (!req || req.product_id !== productId) {
          return NextResponse.json(
            { error: `Your tailor-fit request ${tailorRef} is no longer ready to order. Please check its status on Track Order.` },
            { status: 400 },
          );
        }
        if (lines.some((l) => l.tailorFit?.reference === tailorRef)) continue; // the same request twice
        lines.push({
          productId,
          size: tailorFitSizeLabel(tailorRef),
          quantity: 1, // a tailor-fit piece is made once, to one set of measurements
          title: product.title,
          unitPrice: Number(req.approved_price),
          image: product.image,
          isPrebook: false,
          unitAdvance: Number(req.approved_price),
          tailorFit: {
            requestId: req.id,
            reference: tailorRef,
            price: Number(req.approved_price),
            snapshot: { reference: tailorRef, unit: req.unit, measurements: req.measurements, instructions: req.instructions },
          },
        });
        continue;
      }

      if (!product.sizes.includes(size)) {
        return NextResponse.json({ error: `Choose a valid size for ${product.title}.` }, { status: 400 });
      }
      if (!Number.isInteger(quantity) || quantity < 1 || quantity > MAX_QTY_PER_LINE) {
        return NextResponse.json({ error: `Quantity for ${product.title} must be 1 to ${MAX_QTY_PER_LINE}.` }, { status: 400 });
      }

      const existing = lines.find((l) => !l.tailorFit && l.productId === productId && l.size === size);
      if (existing) {
        existing.quantity = Math.min(MAX_QTY_PER_LINE, existing.quantity + quantity);
      } else {
        const unitPrice = unitPriceFor(product, size);
        const isPrebook = product.prebook_deposit !== null;
        lines.push({
          productId, size, quantity,
          title: product.title, unitPrice, image: product.image, isPrebook,
          unitAdvance: isPrebook ? prebookAdvance(unitPrice, Number(product.prebook_deposit)) : unitPrice,
          tailorFit: null,
        });
      }
    }

    // A pre-booking ships weeks later and is paid in two parts, so it is always its own order.
    const isPrebooking = lines.some((l) => l.isPrebook);
    if (isPrebooking && lines.some((l) => !l.isPrebook)) {
      return NextResponse.json(
        { error: "Pre-booking pieces are ordered separately from ready pieces. Please check them out one after the other." },
        { status: 400 },
      );
    }
    const prebookDelivery = isPrebooking
      ? [...new Set(lines.map((l) => productsById.get(l.productId)?.prebook_delivery).filter(Boolean))].join(", ") || null
      : null;

    // ---- Validate shipping details.
    const shipping = (body.shipping ?? {}) as Record<string, unknown>;
    const name = text(shipping.name, 100) || customer.name;
    const phone = normalizePhone(text(shipping.phone, 20) || customer.phone || "");
    const line1 = text(shipping.line1, 200);
    const line2 = text(shipping.line2, 200);
    const city = text(shipping.city, 100);
    const state = text(shipping.state, 100);
    const postalCode = text(shipping.postalCode, 10);

    if (name.length < 2) return NextResponse.json({ error: "Enter the recipient's name." }, { status: 400 });
    if (!/^\+?[0-9]{10,15}$/.test(phone)) return NextResponse.json({ error: "Enter a valid phone number." }, { status: 400 });
    if (line1.length < 3) return NextResponse.json({ error: "Enter your street address." }, { status: 400 });
    if (city.length < 2) return NextResponse.json({ error: "Enter your city." }, { status: 400 });
    if (state.length < 2) return NextResponse.json({ error: "Enter your state." }, { status: 400 });
    if (!/^[1-9][0-9]{5}$/.test(postalCode)) return NextResponse.json({ error: "Enter a valid 6-digit PIN code." }, { status: 400 });

    const subtotal = lines.reduce((sum, l) => sum + l.unitPrice * l.quantity, 0);
    const settings = await getStoreSettings();
    const shippingFee = shippingFeeFor(subtotal, settings);
    const total = subtotal + shippingFee;
    const confirmed = ORDER_STAGES[0];
    // What Razorpay collects now: the advance for a pre-booking, everything otherwise.
    const { payNow, balance } = isPrebooking ? prebookSplit(lines, shippingFee) : { payNow: total, balance: 0 };

    // ---- Payment method: 'cod' confirms now, 'online' waits for Razorpay.
    const methodRaw = typeof body.paymentMethod === "string" ? body.paymentMethod : "";
    const method = methodRaw === "cod" ? "cod" : methodRaw === "online" ? "online" : "";
    if (!method) {
      return NextResponse.json({ error: "Choose a payment method." }, { status: 400 });
    }
    if (isPrebooking && (method === "cod" || !isRazorpayConfigured())) {
      return NextResponse.json(
        {
          error: method === "cod"
            ? "Pre-booking needs the advance paid online. Please choose Pay Now."
            : "Pre-booking isn't available right now because online payment is off. Please contact us to book.",
        },
        { status: method === "cod" ? 400 : 503 },
      );
    }
    if (method === "online" && !isRazorpayConfigured()) {
      return NextResponse.json(
        { error: "Online payment isn't available right now. Please choose Cash on Delivery." },
        { status: 503 },
      );
    }
    const orderStatus = method === "cod" ? "confirmed" : "pending_payment";
    const paymentMethod = method === "cod" ? "cod" : "razorpay";

    // ---- Insert in one transaction; retry on the (very unlikely) reference collision.
    const client = await db.connect();
    let created: { id: string; reference: string; placed_at: Date } | null = null;
    try {
      for (let attempt = 0; attempt < 5; attempt += 1) {
        const reference = generateOrderReference();
        try {
          await client.query("BEGIN");
          const inserted = await client.query(
            `INSERT INTO orders
               (reference, customer_id, status, contact_name, contact_email, contact_phone,
                ship_line1, ship_line2, ship_city, ship_state, ship_postal_code,
                subtotal, shipping_fee, total, estimated_delivery, payment_method, payment_status,
                is_prebooking, prebook_stage, prebook_delivery, advance_amount, balance_amount)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14,
                     (NOW() AT TIME ZONE 'Asia/Kolkata')::date + $15::int, $16, 'pending',
                     $17, $18, $19, $20, $21)
             RETURNING id, reference, placed_at`,
            [reference, customer.id, orderStatus, name, customer.email, phone, line1, line2 || null,
             city, state, postalCode, subtotal, shippingFee, total,
             // Made to order: the booking's own window applies until the admin sets a date.
             isPrebooking ? null : settings.deliveryDays, paymentMethod,
             isPrebooking, isPrebooking ? "booked" : null, prebookDelivery, isPrebooking ? payNow : 0, balance],
          );
          const order = inserted.rows[0];

          for (const l of lines) {
            if (l.tailorFit) {
              // Made to the customer's measurements: no stock to reserve. Claim the request
              // atomically so it can't be ordered twice.
              const claimed = await client.query(
                `UPDATE tailor_fit_requests SET status = 'ordered', order_id = $3, updated_at = NOW()
                 WHERE id = $1 AND customer_id = $2 AND status = 'approved'`,
                [l.tailorFit.requestId, customer.id, order.id],
              );
              if (claimed.rowCount === 0) throw new TailorFitUnavailableError(l.tailorFit.reference);
              await client.query(
                `INSERT INTO order_items (order_id, product_id, title, size_label, unit_price, quantity, image_url,
                                          tailor_fit_request_id, tailor_fit)
                 VALUES ($1, $2, $3, $4, $5, 1, $6, $7, $8::jsonb)`,
                [order.id, l.productId, l.title, l.size, l.unitPrice, l.image, l.tailorFit.requestId, JSON.stringify(l.tailorFit.snapshot)],
              );
              continue;
            }

            // Reserve stock atomically; NULL stock = made to order (no limit).
            const reserved = await client.query(
              `UPDATE product_sizes SET stock_qty = stock_qty - $3
               WHERE product_id = $1 AND label = $2 AND (stock_qty IS NULL OR stock_qty >= $3)`,
              [l.productId, l.size, l.quantity],
            );
            if (reserved.rowCount === 0) throw new OutOfStockError(`${l.title} (${l.size})`);

            if (l.isPrebook) {
              const slot = await client.query(
                `UPDATE products SET prebook_slots_left = prebook_slots_left - $2
                 WHERE id = $1 AND prebook_slots_left >= $2`,
                [l.productId, l.quantity],
              );
              if (slot.rowCount === 0) throw new OutOfStockError(`${l.title} (pre-booking slots)`);
            }

            await client.query(
              `INSERT INTO order_items (order_id, product_id, title, size_label, unit_price, quantity, image_url, is_prebook, unit_advance)
               VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
              [order.id, l.productId, l.title, l.size, l.unitPrice, l.quantity, l.image, l.isPrebook, l.isPrebook ? l.unitAdvance : null],
            );
          }

          // COD starts the tracking timeline now; online does so once payment is verified.
          if (method === "cod") {
            await client.query(
              `INSERT INTO order_tracking_events (order_id, status, label, description)
               VALUES ($1, 'confirmed', $2, $3)`,
              [order.id, confirmed.label, confirmed.description],
            );
          }
          await client.query("COMMIT");
          created = order;
          break;
        } catch (error) {
          await client.query("ROLLBACK");
          if (error instanceof TailorFitUnavailableError) {
            return NextResponse.json(
              { error: `Your tailor-fit request ${error.message} is no longer ready to order. Please check its status on Track Order.` },
              { status: 409 },
            );
          }
          if (error instanceof OutOfStockError) {
            return NextResponse.json(
              { error: `Sorry, ${error.message} is out of stock. Please update your bag.` },
              { status: 409 },
            );
          }
          const isCollision =
            typeof error === "object" && error !== null &&
            (error as { code?: string; constraint?: string }).code === "23505" &&
            (error as { constraint?: string }).constraint === "orders_reference_key";
          if (!isCollision) throw error;
        }
      }
    } finally {
      client.release();
    }

    if (!created) {
      return NextResponse.json({ error: "Could not place your order. Please try again." }, { status: 500 });
    }

    // ---- Cash on Delivery: the order is live.
    if (method === "cod") {
      return NextResponse.json(
        { order: { id: created.reference, placedAt: created.placed_at, subtotal, shippingFee, total, paymentMethod: "cod" } },
        { status: 201 },
      );
    }

    // ---- Online: open a Razorpay order and return what the checkout popup needs.
    try {
      const rzp = await createRazorpayOrder({
        amountPaise: Math.round(payNow * 100),
        receipt: created.reference,
        notes: { reference: created.reference, payment: balance > 0 ? "pre-booking advance" : "full" },
      });
      await db.query(`UPDATE orders SET razorpay_order_id = $2, updated_at = NOW() WHERE id = $1`, [created.id, rzp.id]);
      return NextResponse.json(
        {
          order: { id: created.reference, subtotal, shippingFee, total, payNow, balance, isPrebooking },
          razorpay: { orderId: rzp.id, amount: rzp.amount, currency: rzp.currency, keyId: razorpayKeyId },
          prefill: { name, email: customer.email, contact: phone },
        },
        { status: 201 },
      );
    } catch {
      console.error("Razorpay order create failed");
      await releasePendingOrder(created.id).catch(() => {});
      return NextResponse.json({ error: "We couldn't start the payment. Please try again." }, { status: 502 });
    }
  } catch {
    console.error("Placing order failed");
    return NextResponse.json({ error: "Unable to place your order. Please try again." }, { status: 500 });
  }
}
