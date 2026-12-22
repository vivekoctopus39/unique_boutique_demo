/** Pre-booking orders: an advance at checkout, then the balance once the piece is ready. */

/** Production steps the admin sets, in order. Keep in step with PREBOOK_STAGES in the store's lib/orders.ts. */
export const PRODUCTION_STAGES = ["booked", "in_production", "ready"];

/** Columns of `orders` that displayStatus needs. */
export const DISPLAY_COLUMNS = "o.status, o.payment_status, o.is_prebooking, o.prebook_stage, o.balance_amount";

/**
 * Status to show for an order (a key of STATUS_META in src/format.js). A pre-booking stays
 * 'confirmed' in the database until it is packed; this says where it really stands.
 */
export function displayStatus(o) {
  if (!o.is_prebooking || o.status !== "confirmed") return o.status;
  if (o.prebook_stage !== "ready") return o.prebook_stage === "in_production" ? "prebook_in_production" : "prebook_confirmed";
  return o.payment_status === "paid" ? "prebook_ready_to_pack" : "prebook_balance_due";
}

/** Why a pre-booking can't be packed yet, or null when it can. */
export function packingBlocker(o) {
  if (!o.is_prebooking) return null;
  if (o.prebook_stage !== "ready") return "Mark this pre-booking as ready before packing it.";
  if (o.payment_status !== "paid") return "The customer hasn't paid the balance yet, so this pre-booking can't be packed.";
  return null;
}
