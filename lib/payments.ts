import db from "@/lib/db";
import { ORDER_STAGES } from "@/lib/orders";

/**
 * Payment lifecycle for orders. All transitions are guarded and idempotent so
 * the browser's verify call and Razorpay's webhook can both run without
 * double-releasing stock or double-confirming an order.
 */

const CONFIRMED = ORDER_STAGES[0]; // { status: 'confirmed', label, description }

type PendingOrder = {
  id: string;
  reference: string;
  customer_id: string;
  total: string;
};

/** Finds an order by its Razorpay order id (any status). */
export async function findOrderByRazorpayId(razorpayOrderId: string): Promise<PendingOrder | null> {
  const { rows } = await db.query<PendingOrder>(
    `SELECT id, reference, customer_id, total FROM orders WHERE razorpay_order_id = $1 LIMIT 1`,
    [razorpayOrderId],
  );
  return rows[0] ?? null;
}

/** Puts an order's reserved stock and pre-booking slots back. Caller holds the row lock. */
async function restoreStock(client: import("@/lib/db").Queryable, orderId: string): Promise<void> {
  await client.query(
    `UPDATE product_sizes s SET stock_qty = s.stock_qty + i.quantity
     FROM order_items i
     WHERE i.order_id = $1 AND s.product_id = i.product_id
       AND s.label = i.size_label AND s.stock_qty IS NOT NULL`,
    [orderId],
  );
  await client.query(
    `UPDATE products p SET prebook_slots_left = prebook_slots_left + i.quantity
     FROM order_items i
     WHERE i.order_id = $1 AND p.id = i.product_id AND p.prebook_slots_left IS NOT NULL`,
    [orderId],
  );
}

/**
 * Marks a still-unpaid order as paid and confirmed. Returns true only on the
 * transition; false if it was already paid or is no longer pending.
 */
export async function markOrderPaid(orderId: string, razorpayPaymentId: string | null): Promise<boolean> {
  const client = await db.connect();
  try {
    await client.query("BEGIN");
    const { rows } = await client.query(
      `SELECT payment_status FROM orders WHERE id = $1 FOR UPDATE`,
      [orderId],
    );
    if (rows.length === 0 || rows[0].payment_status === "paid") {
      await client.query("ROLLBACK");
      return false;
    }
    await client.query(
      `UPDATE orders
       SET status = CASE WHEN status = 'pending_payment' THEN 'confirmed' ELSE status END,
           payment_status = 'paid',
           razorpay_payment_id = COALESCE($2, razorpay_payment_id),
           paid_at = NOW(), updated_at = NOW()
       WHERE id = $1`,
      [orderId, razorpayPaymentId],
    );
    // Start the tracking timeline once (the customer sees this on /track-order).
    await client.query(
      `INSERT INTO order_tracking_events (order_id, status, label, description)
       SELECT $1, 'confirmed', $2, $3
       WHERE NOT EXISTS (SELECT 1 FROM order_tracking_events WHERE order_id = $1 AND status = 'confirmed')`,
      [orderId, CONFIRMED.label, CONFIRMED.description],
    );
    await client.query("COMMIT");
    return true;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

/**
 * Cancels an unpaid order and returns its stock. Returns true only on the
 * transition from 'pending_payment'; safe to call more than once.
 */
export async function releasePendingOrder(orderId: string): Promise<boolean> {
  const client = await db.connect();
  try {
    await client.query("BEGIN");
    const { rows } = await client.query(
      `SELECT id FROM orders WHERE id = $1 AND status = 'pending_payment' FOR UPDATE`,
      [orderId],
    );
    if (rows.length === 0) {
      await client.query("ROLLBACK");
      return false;
    }
    await restoreStock(client, orderId);
    await client.query(
      `UPDATE orders SET status = 'cancelled', payment_status = 'failed', updated_at = NOW() WHERE id = $1`,
      [orderId],
    );
    await client.query("COMMIT");
    return true;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

/**
 * Frees stock held by online checkouts that were never paid. Called lazily
 * before a new order is placed, so there is no cron to run.
 */
export async function sweepExpiredPendingOrders(olderThanMinutes = 30): Promise<void> {
  try {
    const { rows } = await db.query<{ id: string }>(
      `SELECT id FROM orders
       WHERE status = 'pending_payment' AND placed_at < NOW() - make_interval(mins => $1)`,
      [olderThanMinutes],
    );
    for (const row of rows) {
      await releasePendingOrder(row.id).catch(() => {});
    }
  } catch {
    // Best-effort cleanup; never block a checkout because of it.
  }
}
