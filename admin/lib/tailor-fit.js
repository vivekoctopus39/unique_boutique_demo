/** Custom Tailor-Fit labels for the admin app. Keep in step with the storefront's lib/tailor-fit.ts. */

export const MEASUREMENT_LABELS = {
  bust: "Bust",
  waist: "Waist",
  hip: "Hip",
  height: "Height",
  shoulder: "Shoulder",
  sleeveLength: "Sleeve length",
  armhole: "Armhole",
  topLength: "Top / kurta length",
  bottomLength: "Bottom length",
};

export const UNIT_LABEL = { in: "in", cm: "cm" };

export const STATUSES = ["pending", "changes_requested", "approved", "rejected", "ordered", "cancelled"];

export const toDto = (r) => ({
  id: String(r.id),
  reference: r.reference,
  status: r.status,
  customerId: String(r.customer_id),
  customerAccount: r.customer_name ? { name: r.customer_name, email: r.customer_email } : null,
  productId: r.product_id,
  productTitle: r.product_title,
  productImage: r.product_image,
  productCategory: r.product_category ?? null,
  basePrice: Number(r.base_price),
  approvedPrice: r.approved_price === null ? null : Number(r.approved_price),
  unit: r.unit,
  measurements: r.measurements ?? {},
  instructions: r.instructions,
  contact: { name: r.contact_name, phone: r.contact_phone, email: r.contact_email },
  delivery: {
    line1: r.ship_line1,
    line2: r.ship_line2,
    landmark: r.ship_landmark,
    city: r.ship_city,
    state: r.ship_state,
    postalCode: r.ship_postal_code,
  },
  adminNote: r.admin_note,
  reviewedAt: r.reviewed_at,
  orderReference: r.order_reference ?? null,
  createdAt: r.created_at,
  updatedAt: r.updated_at,
});

export const SELECT = `
  SELECT t.*, c.full_name AS customer_name, c.email AS customer_email,
         p.category AS product_category, o.reference AS order_reference
  FROM tailor_fit_requests t
  LEFT JOIN customers c ON c.id = t.customer_id
  LEFT JOIN products p ON p.id = t.product_id
  LEFT JOIN orders o ON o.id = t.order_id`;
