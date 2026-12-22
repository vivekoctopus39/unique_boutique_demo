/** Catalogue constants mirrored from the storefront (types/index.ts, lib/orders.ts). */

export const CATEGORIES = [
  { value: "saree", label: "Saree", prefix: "sar" },
  { value: "suits", label: "Suits", prefix: "sut" },
  { value: "premium-design-collection", label: "Premium Design Collection", prefix: "prm" },
  { value: "indo-western", label: "Indo Western", prefix: "ind" },
  { value: "lehenga", label: "Lehenga", prefix: "leh" },
];

export const SUIT_SUBTYPES = ["3-piece-set", "2-piece-set", "co-ord-set", "kurtis"];

/**
 * Sections ("subcategory") per category, shown on the storefront menus and
 * filters. Required for suits, optional for the others. Keep in step with
 * data/mockProducts.ts and products_subcategory_check in queries/products_migration.sql.
 */
export const SUBCATEGORIES = {
  suits: [
    { value: "3-piece-set", label: "3 piece set" },
    { value: "2-piece-set", label: "2 piece set" },
    { value: "co-ord-set", label: "Co-ord set" },
    { value: "kurtis", label: "Kurtis" },
  ],
  saree: [
    { value: "kanjivaram-silk", label: "Kanjivaram Silk" },
    { value: "banarasi-katan", label: "Banarasi Katan" },
    { value: "chanderi-cotton", label: "Chanderi & Cotton" },
    { value: "organza-tissue", label: "Organza & Tissue" },
    { value: "bridal-sarees", label: "Bridal Sarees" },
  ],
  "indo-western": [
    { value: "cape-drape-sets", label: "Cape & Drape Sets" },
    { value: "dhoti-jumpsuits", label: "Dhoti Jumpsuits" },
    { value: "pre-draped-sarees", label: "Pre-Draped Sarees" },
    { value: "sharara-sets", label: "Sharara Sets" },
  ],
  lehenga: [
    { value: "bridal-lehengas", label: "Bridal Lehengas" },
    { value: "sangeet-mehendi", label: "Sangeet & Mehendi" },
    { value: "reception-edit", label: "Reception Edit" },
    { value: "heirloom-lehengas", label: "Heirloom Lehengas" },
  ],
};
export const PREMIUM_LINES = ["saree", "suits", "indo-western", "lehenga"];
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
