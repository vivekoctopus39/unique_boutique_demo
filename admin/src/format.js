const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
const date = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "Asia/Kolkata" });
const dateTime = new Intl.DateTimeFormat("en-IN", {
  day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: true, timeZone: "Asia/Kolkata",
});

export const formatINR = (n) => inr.format(Number(n) || 0);
export const formatDate = (value) => (value ? date.format(new Date(value)) : "—");
export const formatDateTime = (value) => (value ? dateTime.format(new Date(value)) : "—");
export const userCode = (id) => `#USR-${String(id).padStart(3, "0")}`;

export const STATUS_META = {
  pending_payment: { label: "Payment pending", tone: "grey" },
  confirmed: { label: "Processing", tone: "blue" },
  // Pre-bookings before packing; worked out by displayStatus in lib/prebooking.js.
  prebook_confirmed: { label: "Pre-booking Confirmed", tone: "blue" },
  prebook_in_production: { label: "In production", tone: "purple" },
  prebook_balance_due: { label: "Ready · balance due", tone: "amber" },
  prebook_ready_to_pack: { label: "Ready to pack · paid", tone: "green" },
  packed: { label: "Packed", tone: "amber" },
  shipped: { label: "Shipped", tone: "purple" },
  out_for_delivery: { label: "Out for delivery", tone: "purple" },
  delivered: { label: "Delivered", tone: "green" },
  cancelled: { label: "Cancelled", tone: "red" },
};

export const PAYMENT_META = {
  paid: { label: "Paid", tone: "green" },
  advance_paid: { label: "Advance paid", tone: "amber" },
  pending: { label: "Unpaid", tone: "amber" },
  failed: { label: "Failed", tone: "red" },
  refunded: { label: "Refunded", tone: "grey" },
};

export const GENDER_LABEL = { women: "Women", men: "Men", other: "Other" };

export const PAYMENT_METHOD_LABEL ={ razorpay: "Online", cod: "Cash on Delivery" };

/** Short payment summary for a row, e.g. "Online · Paid" or "COD · Unpaid". */
export const paymentLabel = (method, status) => {
  const m = method === "cod" ? "COD" : method === "razorpay" ? "Online" : "";
  const s = PAYMENT_META[status]?.label ?? "";
  return [m, s].filter(Boolean).join(" · ") || "—";
};

export const CATEGORY_LABEL = {
  saree: "Saree",
  suits: "Suits",
  "premium-design-collection": "Premium",
  "indo-western": "Indo Western",
  lehenga: "Lehenga",
};
