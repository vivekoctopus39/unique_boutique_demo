/** Catalogue constants mirrored from the storefront (types/index.ts, lib/orders.ts). */

export const CATEGORIES = [
  { value: "saree", label: "Saree", prefix: "sar" },
  { value: "suits", label: "Suits", prefix: "sut" },
  { value: "premium-design-collection", label: "Premium Design Collection", prefix: "prm" },
  { value: "indo-western", label: "Indo Western", prefix: "ind" },
  { value: "lahanga", label: "Lahanga", prefix: "lah" },
];

export const SUIT_SUBTYPES = ["3-piece-set", "2-piece-set", "co-ord-set", "kurtis"];
export const PREMIUM_LINES = ["saree", "suits", "indo-western", "lahanga"];
export const BADGES = ["New", "Bestseller", "Limited Edition", "Exclusive", "Handcrafted"];

/** Keep in step with ORDER_STAGES in lib/orders.ts so tracking reads the same. */
export const ORDER_STAGES = [
  { status: "confirmed", label: "Order confirmed", description: "Your order has been logged with the studio." },
  { status: "packed", label: "Quality check & packing", description: "Pieces steamed, inspected and packed in cloth bags." },
  { status: "shipped", label: "Shipped", description: "Handed over to our courier partner." },
  { status: "out_for_delivery", label: "Out for delivery", description: "Arriving with your local delivery partner." },
  { status: "delivered", label: "Delivered", description: "Delivered to your doorstep." },
];

export const ORDER_STATUSES = ["pending_payment", ...ORDER_STAGES.map((s) => s.status), "cancelled"];

// Revenue and sales figures ignore these: a never-paid online checkout and cancellations.
export const NON_SALE_STATUSES = ["pending_payment", "cancelled"];
