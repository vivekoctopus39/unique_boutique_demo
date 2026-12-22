import { badRequest } from "../../../lib/http.js";
import { CATEGORIES, SUBCATEGORIES, PREMIUM_LINES, BADGES } from "../../../lib/catalog.js";

const isImageUrl = (v) => /^\/api\/images\/\d+$/.test(v) || /^https:\/\/[^\s]+$/.test(v);
const isVideoUrl = (v) =>
  /^\/api\/videos\/\d+$/.test(v) || /^\/videos\/[\w.-]+\.(mp4|webm)$/i.test(v) || /^https:\/\/[^\s]+$/.test(v);

function str(value, max = 200) {
  return typeof value === "string" ? value.trim().replace(/\s+/g, " ").slice(0, max) : "";
}

function money(value, label, { optional = false } = {}) {
  if (optional && (value === null || value === undefined || value === "")) return null;
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0 || n > 10_000_000) throw badRequest(`${label} must be a positive amount.`);
  return Math.round(n * 100) / 100;
}

export function parseProduct(body) {
  const title = str(body.title, 150);
  if (title.length < 2) throw badRequest("Enter a product title.");

  const category = CATEGORIES.find((c) => c.value === body.category)?.value;
  if (!category) throw badRequest("Choose a category.");

  const sections = SUBCATEGORIES[category] ?? [];
  const subcategory = sections.some((s) => s.value === body.subcategory) ? body.subcategory : null;
  // Every category with sections needs one, so each product shows under a menu section.
  if (sections.length && !subcategory) {
    throw badRequest(category === "suits" ? "Choose a suit type." : "Choose a section.");
  }
  const premiumLine =
    category === "premium-design-collection" && PREMIUM_LINES.includes(body.premiumLine) ? body.premiumLine : null;
  if (category === "premium-design-collection" && !premiumLine) throw badRequest("Choose a premium line.");

  const imageUrl = str(body.imageUrl, 500);
  if (!isImageUrl(imageUrl)) throw badRequest("Upload a main product image.");
  const hoverImageUrl = str(body.hoverImageUrl, 500) || null;
  if (hoverImageUrl && !isImageUrl(hoverImageUrl)) throw badRequest("Hover image is not valid.");
  const hoverVideoUrl = str(body.hoverVideoUrl, 500) || null;
  if (hoverVideoUrl && !isVideoUrl(hoverVideoUrl)) throw badRequest("Hover video is not valid.");

  const fabric = str(body.fabric, 100);
  const color = str(body.color, 100);
  const work = str(body.work, 100); // optional; saved as "" when left blank
  if (!fabric || !color) throw badRequest("Fabric and colour are required.");

  const badge = BADGES.includes(body.badge) ? body.badge : null;

  const onSale = Boolean(body.onSale);
  let saleEndsAt = null;
  if (onSale && body.saleEndsAt) {
    const date = new Date(body.saleEndsAt);
    if (Number.isNaN(date.getTime())) throw badRequest("Sale end date is not valid.");
    saleEndsAt = date.toISOString();
  }
  let preBooking = null;
  if (body.preBooking) {
    const pb = body.preBooking;
    if (!(Number(pb.depositAmount) > 0)) throw badRequest("Enter the booking amount customers pay to pre-book.");
    if (Number(pb.depositAmount) >= Number(body.price)) throw badRequest("The booking amount must be less than the price.");
    const slotsLeft = Number(pb.slotsLeft);
    if (!Number.isInteger(slotsLeft) || slotsLeft < 0) throw badRequest("Pre-booking slots must be a whole number.");
    preBooking = {
      depositAmount: money(pb.depositAmount, "Booking amount"),
      expectedDelivery: str(pb.expectedDelivery, 60) || "4–6 weeks",
      slotsLeft,
      note: str(pb.note, 300),
    };
  }

  const rawSizes = Array.isArray(body.sizes) ? body.sizes : [];
  const sizes = [];
  for (const raw of rawSizes) {
    const label = str(raw?.label, 40);
    if (!label) continue;
    if (sizes.some((s) => s.label.toLowerCase() === label.toLowerCase())) {
      throw badRequest(`Size "${label}" is listed twice.`);
    }
    // Optional: blank means this size costs the product's sell price.
    const sizePrice = money(raw.price, `Sell price for "${label}"`, { optional: true });
    let stockQty = null;
    if (raw.stockQty !== null && raw.stockQty !== undefined && raw.stockQty !== "") {
      stockQty = Number(raw.stockQty);
      if (!Number.isInteger(stockQty) || stockQty < 0 || stockQty > 100000) {
        throw badRequest(`Stock for "${label}" must be a whole number.`);
      }
    }
    sizes.push({ label, stockQty, price: sizePrice });
  }
  if (sizes.length === 0) throw badRequest("Add at least one size.");
  if (sizes.length > 20) throw badRequest("Too many sizes.");

  // Sell price = what a shopper pays. Actual price = the price it is marked down from,
  // and the base a festival discount comes off.
  const price = money(body.price, "Sell price");
  const mrp = money(body.mrp, "Actual price", { optional: true });
  if (mrp !== null && mrp < price) throw badRequest("Actual price must be greater than or equal to the sell price.");
  if (onSale && mrp === null) throw badRequest("Set an actual price higher than the sell price to show a sale.");

  // Rating and review count shown on the store ("★ 4.8 · 31 reviews"), typed in by the admin.
  const rating = body.rating === undefined || body.rating === "" || body.rating === null ? 0 : Number(body.rating);
  if (!Number.isFinite(rating) || rating < 0 || rating > 5) throw badRequest("Rating must be between 0 and 5.");
  const reviewCount =
    body.reviewCount === undefined || body.reviewCount === "" || body.reviewCount === null ? 0 : Number(body.reviewCount);
  if (!Number.isInteger(reviewCount) || reviewCount < 0 || reviewCount > 1_000_000) {
    throw badRequest("Number of reviews must be a whole number of 0 or more.");
  }
  const rounded = Math.round(rating * 10) / 10; // one decimal place, like 4.8
  if ((rounded > 0) !== (reviewCount > 0)) {
    throw badRequest("Set both the rating and the number of reviews, or leave both at 0 to show no rating.");
  }

  return {
    title, category, subcategory, premiumLine, price, mrp, imageUrl, hoverImageUrl, hoverVideoUrl,
    fabric, color, work, badge,
    rating: rounded, reviewCount, showRating: body.showRating !== false,
    isNewArrival: Boolean(body.isNewArrival),
    isExclusive: Boolean(body.isExclusive),
    onSale, saleEndsAt, preBooking,
    isPublished: body.isPublished !== false,
    // Custom Tailor-Fit in the store pop-up. When the form doesn't say, sarees (draped, not
    // stitched) start without it and everything else with it.
    offersTailorFit:
      typeof body.offersTailorFit === "boolean"
        ? body.offersTailorFit
        : !(category === "saree" || premiumLine === "saree"),
    sizes,
  };
}

export function toDto(row, sizes = []) {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    category: row.category,
    subcategory: row.subcategory,
    premiumLine: row.premium_line,
    price: Number(row.price),
    mrp: row.mrp === null ? null : Number(row.mrp),
    imageUrl: row.image_url,
    hoverImageUrl: row.hover_image_url,
    hoverVideoUrl: row.hover_video_url,
    fabric: row.fabric,
    color: row.color,
    work: row.work,
    badge: row.badge,
    isNewArrival: row.is_new_arrival,
    isExclusive: row.is_exclusive,
    onSale: row.on_sale,
    saleEndsAt: row.sale_ends_at,
    preBooking:
      row.prebook_deposit === null
        ? null
        : {
            depositAmount: Number(row.prebook_deposit),
            expectedDelivery: row.prebook_delivery,
            slotsLeft: row.prebook_slots_left,
            note: row.prebook_note,
          },
    isPublished: row.is_published,
    offersTailorFit: row.offers_tailor_fit,
    rating: Number(row.rating),
    reviewCount: row.review_count,
    showRating: row.show_rating,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    sizes: sizes.map((s) => ({
      label: s.label,
      price: s.price === null ? null : Number(s.price),
      stockQty: s.stock_qty,
    })),
  };
}

export const columns = (p) => [
  p.title, p.category, p.subcategory, p.premiumLine, p.price, p.mrp, p.imageUrl, p.hoverImageUrl,
  p.fabric, p.color, p.work, p.badge, p.isNewArrival, p.isExclusive, p.onSale, p.saleEndsAt,
  p.preBooking?.depositAmount ?? null, p.preBooking?.expectedDelivery ?? null,
  p.preBooking?.slotsLeft ?? null, p.preBooking?.note ?? null, p.isPublished, p.hoverVideoUrl,
  p.offersTailorFit, p.rating, p.reviewCount, p.showRating,
];

export async function writeSizes(client, productId, sizes) {
  await client.query("DELETE FROM product_sizes WHERE product_id = $1", [productId]);
  for (const [position, size] of sizes.entries()) {
    await client.query(
      `INSERT INTO product_sizes (product_id, label, stock_qty, position, price) VALUES ($1, $2, $3, $4, $5)`,
      [productId, size.label, size.stockQty, position, size.price],
    );
  }
}
