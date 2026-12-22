/**
 * Custom Tailor-Fit: the measurement form and its rules, shared by the request
 * form (browser) and the API (server) so both validate the same way.
 * The admin app mirrors the labels in admin/lib/tailor-fit.js.
 */

export type MeasurementUnit = "in" | "cm";

/**
 * True for sarees, including premium sarees (Premium Design Collection, premium line "saree").
 * A saree is draped rather than stitched to size, so it gets no Size Guide.
 * Whether a product offers Custom Tailor-Fit is a separate admin switch (products.offers_tailor_fit).
 */
export const isSaree = (category: string, premiumLine?: string | null) =>
  category === "saree" || premiumLine === "saree";

export type MeasurementKey =
  | "bust"
  | "waist"
  | "hip"
  | "height"
  | "shoulder"
  | "sleeveLength"
  | "armhole"
  | "topLength"
  | "bottomLength";

export const MEASUREMENTS: { key: MeasurementKey; label: string; hint: string; required: boolean }[] = [
  { key: "bust", label: "Bust", hint: "Around the fullest part of the bust", required: true },
  { key: "waist", label: "Waist", hint: "Around the natural waistline", required: true },
  { key: "hip", label: "Hip", hint: "Around the fullest part of the hips", required: true },
  { key: "height", label: "Height", hint: "Without footwear", required: true },
  { key: "shoulder", label: "Shoulder", hint: "Shoulder point to shoulder point", required: false },
  { key: "sleeveLength", label: "Sleeve length", hint: "Shoulder point to where the sleeve should end", required: false },
  { key: "armhole", label: "Armhole", hint: "Around the arm at the armpit", required: false },
  { key: "topLength", label: "Top / kurta length", hint: "Shoulder to where the top should end", required: false },
  { key: "bottomLength", label: "Bottom length", hint: "Waist to where the bottom should end", required: false },
];

export const UNIT_LABEL: Record<MeasurementUnit, string> = { in: "inches", cm: "cm" };

/** Plausible ranges in inches; cm ranges are these × 2.54. */
const RANGE_IN: Record<MeasurementKey, [number, number]> = {
  bust: [20, 70],
  waist: [16, 70],
  hip: [20, 75],
  height: [48, 84],
  shoulder: [9, 25],
  sleeveLength: [3, 35],
  armhole: [8, 30],
  topLength: [12, 60],
  bottomLength: [15, 50],
};

export function rangeFor(key: MeasurementKey, unit: MeasurementUnit): [number, number] {
  const [min, max] = RANGE_IN[key];
  return unit === "in" ? [min, max] : [Math.floor(min * 2.54), Math.ceil(max * 2.54)];
}

export type Measurements = Partial<Record<MeasurementKey, number>>;

/** Parses and checks raw measurement input. Returns the clean values, or the first problem. */
export function parseMeasurements(
  raw: unknown,
  unit: MeasurementUnit,
): { ok: true; values: Measurements } | { ok: false; error: string } {
  const input = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const values: Measurements = {};
  for (const m of MEASUREMENTS) {
    const text = input[m.key];
    const empty = text === undefined || text === null || String(text).trim() === "";
    if (empty) {
      if (m.required) return { ok: false, error: `Enter your ${m.label.toLowerCase()} measurement.` };
      continue;
    }
    const n = Number(text);
    const [min, max] = rangeFor(m.key, unit);
    if (!Number.isFinite(n) || n < min || n > max) {
      return { ok: false, error: `${m.label} should be between ${min} and ${max} ${UNIT_LABEL[unit]}.` };
    }
    values[m.key] = Math.round(n * 10) / 10; // one decimal place is plenty
  }
  return { ok: true, values };
}

export type TailorFitStatus = "pending" | "changes_requested" | "approved" | "rejected" | "ordered" | "cancelled";

export const STATUS_TEXT: Record<TailorFitStatus, { label: string; tone: "amber" | "blue" | "green" | "red" | "grey" }> = {
  pending: { label: "Under review", tone: "amber" },
  changes_requested: { label: "Changes needed", tone: "blue" },
  approved: { label: "Approved — ready to order", tone: "green" },
  rejected: { label: "Not approved", tone: "red" },
  ordered: { label: "Ordered", tone: "grey" },
  cancelled: { label: "Cancelled", tone: "grey" },
};

/** The size label stored on the order line. */
export const tailorFitSizeLabel = (reference: string) => `Custom Tailor-Fit (${reference})`;

export type TailorFitDelivery = {
  name: string;
  phone: string;
  email: string;
  line1: string;
  line2: string;
  landmark: string;
  city: string;
  state: string;
  postalCode: string;
};

/** A request as the customer sees it (GET /api/tailor-fit). */
export type TailorFitRequest = {
  reference: string;
  status: TailorFitStatus;
  productId: string | null;
  productTitle: string;
  productImage: string;
  basePrice: number;
  approvedPrice: number | null;
  unit: MeasurementUnit;
  measurements: Measurements;
  instructions: string;
  delivery: TailorFitDelivery;
  adminNote: string;
  createdOn: string;
  orderReference: string | null;
};
