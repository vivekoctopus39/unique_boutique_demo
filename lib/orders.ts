import { randomInt } from "crypto";
import type { Queryable } from "@/lib/db";
import type { OrderStatus, PrebookPayment, PrebookStage, TrackedOrder } from "@/types";

/** Happy-path sequence shown on the tracking timeline. */
export const ORDER_STAGES: { status: OrderStatus; label: string; description: string }[] = [
  {
    status: "confirmed",
    label: "Order confirmed",
    description: "Your order has been logged with the studio.",
  },
  {
    status: "packed",
    label: "Quality check & packing",
    description: "Pieces steamed, inspected and packed in cloth bags.",
  },
  {
    status: "shipped",
    label: "Shipped",
    description: "Handed over to our courier partner.",
  },
  {
    status: "out_for_delivery",
    label: "Out for delivery",
    description: "Arriving with your local delivery partner.",
  },
  {
    status: "delivered",
    label: "Delivered",
    description: "Delivered to your doorstep.",
  },
];

/**
 * Steps a pre-booking goes through before packing. They replace the plain "confirmed" step on
 * its timeline and are also the `status` of its tracking events. Keep in step with
 * PREBOOK_STAGES in admin/lib/prebooking.js.
 */
export const PREBOOK_STAGES = [
  {
    status: "confirmed",
    label: "Pre-booking confirmed",
    description: "Your advance is received and your piece is reserved.",
  },
  {
    status: "in_production",
    label: "In production",
    description: "Our artisans are making your piece.",
  },
  {
    status: "ready",
    label: "Ready",
    description: "Your piece is finished.",
  },
  {
    status: "balance_paid",
    label: "Balance paid",
    description: "Paid in full. Your order moves to packing.",
  },
];

export const ORDER_STATUSES: OrderStatus[] = [
  ...ORDER_STAGES.map((stage) => stage.status),
  "cancelled",
];

// No 0/O/1/I/L so IDs are easy to read out over the phone.
const REFERENCE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

/** e.g. UB-261212-K7Q2XM — date prefix + 6 random chars (~887M combos/day). */
export function generateOrderReference(now = new Date()): string {
  const date = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    year: "2-digit",
    month: "2-digit",
    day: "2-digit",
  })
    .formatToParts(now)
    .reduce<Record<string, string>>((acc, part) => ({ ...acc, [part.type]: part.value }), {});

  let suffix = "";
  for (let i = 0; i < 6; i += 1) {
    suffix += REFERENCE_ALPHABET[randomInt(REFERENCE_ALPHABET.length)];
  }
  return `UB-${date.year}${date.month}${date.day}-${suffix}`;
}

export const ORDER_REFERENCE_PATTERN = /^UB-\d{6}-[A-Z0-9]{6}$/;

export function normalizeReference(value: unknown): string {
  return typeof value === "string" ? value.trim().toUpperCase() : "";
}

export function normalizePhone(value: string): string {
  return value.trim().replace(/[()\-\s]/g, "");
}

const dateFmt = new Intl.DateTimeFormat("en-IN", {
  timeZone: "Asia/Kolkata",
  day: "2-digit",
  month: "short",
  year: "numeric",
});
const dateTimeFmt = new Intl.DateTimeFormat("en-IN", {
  timeZone: "Asia/Kolkata",
  day: "2-digit",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  hour12: true,
});

/** Pre-booking columns of `orders`; select them with PREBOOK_COLUMNS. */
export type PrebookColumns = {
  payment_status: string;
  is_prebooking: boolean;
  prebook_stage: PrebookStage | null;
  prebook_delivery: string | null;
  advance_amount: string;
  balance_amount: string;
};

export const PREBOOK_COLUMNS =
  "payment_status, is_prebooking, prebook_stage, prebook_delivery, advance_amount, balance_amount";

/** The customer-facing payment summary of a pre-booking; undefined for ordinary orders. */
export function prebookPayment(order: PrebookColumns & { status: OrderStatus }): PrebookPayment | undefined {
  if (!order.is_prebooking) return undefined;
  const stage = order.prebook_stage ?? "booked";
  return {
    stage,
    advance: Number(order.advance_amount),
    balance: Number(order.balance_amount),
    balancePaid: order.payment_status === "paid",
    balancePayable:
      order.status === "confirmed" && order.payment_status === "advance_paid" && stage === "ready",
  };
}

type OrderRow = {
  id: string;
  reference: string;
  customer_id: string;
  status: OrderStatus;
  contact_email: string;
  contact_phone: string;
  subtotal: string;
  shipping_fee: string;
  total: string;
  courier: string | null;
  awb: string | null;
  estimated_delivery: Date | null;
  placed_at: Date;
} & PrebookColumns;

export type OrderRecord = OrderRow;

/** Loads an order row by its public reference. */
export async function findOrderByReference(
  db: Queryable,
  reference: string,
): Promise<OrderRow | null> {
  const result = await db.query<OrderRow>(
    `SELECT id, reference, customer_id, status, contact_email, contact_phone,
            subtotal, shipping_fee, total, courier, awb, estimated_delivery, placed_at,
            ${PREBOOK_COLUMNS}
     FROM orders WHERE reference = $1 LIMIT 1`,
    [reference],
  );
  return result.rows[0] ?? null;
}

/** Builds the shape the OrderTimeline component renders. */
export async function buildTrackedOrder(
  db: Queryable,
  order: OrderRow,
): Promise<TrackedOrder> {
  const [items, events] = await Promise.all([
    db.query(
      `SELECT title, size_label, quantity, image_url, unit_price
       FROM order_items WHERE order_id = $1 ORDER BY id`,
      [order.id],
    ),
    db.query(
      `SELECT status, label, description, occurred_at
       FROM order_tracking_events WHERE order_id = $1 ORDER BY occurred_at, id`,
      [order.id],
    ),
  ]);

  const eventByStatus = new Map<string, { label: string; description: string | null; occurred_at: Date }>();
  for (const event of events.rows) eventByStatus.set(event.status, event);

  const prebooking = prebookPayment(order);
  let path: { status: string; label: string; description: string }[] = ORDER_STAGES;
  let reachedIndex = ORDER_STAGES.findIndex((stage) => stage.status === order.status);
  if (prebooking) {
    const production = PREBOOK_STAGES
      // Nothing left to pay when the booking amount covered everything.
      .filter((stage) => stage.status !== "balance_paid" || prebooking.balance > 0);
    path = [...production, ...ORDER_STAGES.slice(1)];
    if (order.status === "confirmed") {
      reachedIndex = ["booked", "in_production", "ready"].indexOf(prebooking.stage);
      if (prebooking.balance > 0 && prebooking.balancePaid) reachedIndex = production.length - 1;
    } else {
      reachedIndex = path.findIndex((stage) => stage.status === order.status);
    }
  }
  const expected = order.estimated_delivery ? dateFmt.format(order.estimated_delivery) : null;

  const stages = path.map((stage, index) => {
    const event = eventByStatus.get(stage.status);
    const done = reachedIndex >= index || Boolean(event);
    return {
      label: event?.label ?? stage.label,
      description: event?.description ?? stage.description,
      date: event
        ? dateTimeFmt.format(event.occurred_at)
        : done
          ? "Completed"
          : stage.status === "delivered" && expected
          ? `Expected ${expected}`
          : "Pending",
      done,
    };
  });

  if (order.status === "cancelled") {
    const event = eventByStatus.get("cancelled");
    stages.push({
      label: "Cancelled",
      description: event?.description ?? "This order has been cancelled.",
      date: event ? dateTimeFmt.format(event.occurred_at) : "",
      done: true,
    });
  }

  return {
    id: order.reference,
    status: order.status,
    placedOn: dateFmt.format(order.placed_at),
    courier: order.courier ?? "Assigned at dispatch",
    awb: order.awb ?? "—",
    estimatedDelivery: order.status === "cancelled" ? "—" : (expected ?? order.prebook_delivery ?? "—"),
    total: Number(order.total),
    prebooking,
    items: items.rows.map((item) => ({
      title: item.title,
      size: item.size_label,
      qty: item.quantity,
      image: item.image_url ?? "",
    })),
    stages,
  };
}
