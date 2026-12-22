// Server-only helpers for the Custom Tailor-Fit API routes.
import { randomInt } from "node:crypto";
import { normalizePhone } from "@/lib/orders";
import {
  parseMeasurements,
  type Measurements,
  type MeasurementUnit,
  type TailorFitDelivery,
  type TailorFitRequest,
  type TailorFitStatus,
} from "@/lib/tailor-fit";

const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

/** e.g. TF-261217-K7Q2 */
export function generateTailorFitReference(now = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", year: "2-digit", month: "2-digit", day: "2-digit" })
    .formatToParts(now)
    .reduce<Record<string, string>>((acc, p) => ({ ...acc, [p.type]: p.value }), {});
  let suffix = "";
  for (let i = 0; i < 4; i += 1) suffix += ALPHABET[randomInt(ALPHABET.length)];
  return `TF-${parts.year}${parts.month}${parts.day}-${suffix}`;
}

export const TAILOR_FIT_REFERENCE = /^TF-\d{6}-[A-Z0-9]{4}$/;

const text = (value: unknown, max: number) =>
  typeof value === "string" ? value.trim().replace(/\s+/g, " ").slice(0, max) : "";

export type ParsedTailorFit = {
  unit: MeasurementUnit;
  measurements: Measurements;
  instructions: string;
  delivery: TailorFitDelivery;
};

/** Validates the request form. Returns clean values or a message for the customer. */
export function parseTailorFitBody(body: Record<string, unknown>): { ok: true; value: ParsedTailorFit } | { ok: false; error: string } {
  const unit: MeasurementUnit = body.unit === "cm" ? "cm" : "in";
  const measured = parseMeasurements(body.measurements, unit);
  if (!measured.ok) return measured;
  // Keep the customer's line breaks in instructions.
  const instructions = typeof body.instructions === "string" ? body.instructions.trim().slice(0, 1000) : "";

  const d = (body.delivery ?? {}) as Record<string, unknown>;
  const delivery: TailorFitDelivery = {
    name: text(d.name, 100),
    phone: normalizePhone(text(d.phone, 20)),
    email: text(d.email, 254).toLowerCase(),
    line1: text(d.line1, 200),
    line2: text(d.line2, 200),
    landmark: text(d.landmark, 120),
    city: text(d.city, 100),
    state: text(d.state, 100),
    postalCode: text(d.postalCode, 10),
  };
  if (delivery.name.length < 2) return { ok: false, error: "Enter your full name." };
  if (!/^(\+?91|0)?[6-9][0-9]{9}$/.test(delivery.phone)) return { ok: false, error: "Enter a valid 10-digit mobile number." };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(delivery.email)) return { ok: false, error: "Enter a valid email address." };
  if (delivery.line1.length < 5) return { ok: false, error: "Enter your full delivery address (house / flat and street)." };
  if (delivery.city.length < 2) return { ok: false, error: "Enter your city." };
  if (delivery.state.length < 2) return { ok: false, error: "Enter your state." };
  if (!/^[1-9][0-9]{5}$/.test(delivery.postalCode)) return { ok: false, error: "Enter a valid 6-digit PIN code." };

  return { ok: true, value: { unit, measurements: measured.values, instructions, delivery } };
}

export type TailorFitRow = {
  id: string;
  reference: string;
  status: TailorFitStatus;
  product_id: string | null;
  product_title: string;
  product_image: string;
  base_price: string;
  approved_price: string | null;
  unit: MeasurementUnit;
  measurements: Measurements;
  instructions: string;
  contact_name: string;
  contact_phone: string;
  contact_email: string;
  ship_line1: string;
  ship_line2: string;
  ship_landmark: string;
  ship_city: string;
  ship_state: string;
  ship_postal_code: string;
  admin_note: string;
  created_at: Date;
  order_reference: string | null;
};

const dateFmt = new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", day: "2-digit", month: "short", year: "numeric" });

export const toTailorFitRequest = (r: TailorFitRow): TailorFitRequest => ({
  reference: r.reference,
  status: r.status,
  productId: r.product_id,
  productTitle: r.product_title,
  productImage: r.product_image,
  basePrice: Number(r.base_price),
  approvedPrice: r.approved_price === null ? null : Number(r.approved_price),
  unit: r.unit,
  measurements: r.measurements,
  instructions: r.instructions,
  delivery: {
    name: r.contact_name,
    phone: r.contact_phone,
    email: r.contact_email,
    line1: r.ship_line1,
    line2: r.ship_line2,
    landmark: r.ship_landmark,
    city: r.ship_city,
    state: r.ship_state,
    postalCode: r.ship_postal_code,
  },
  adminNote: r.admin_note,
  createdOn: dateFmt.format(r.created_at),
  orderReference: r.order_reference,
});

export const SELECT_TAILOR_FIT = `
  SELECT t.*, o.reference AS order_reference
  FROM tailor_fit_requests t
  LEFT JOIN orders o ON o.id = t.order_id`;
