import { NextResponse } from "next/server";
import { withAdmin } from "../../../lib/auth.js";
import db from "../../../lib/db.js";
import { HttpError, badRequest, str } from "../../../lib/http.js";

const toDto = (s) => ({
  phone: s.phone,
  whatsapp: s.whatsapp,
  email: s.email,
  address: s.address,
  instagram: s.instagram,
  instagramHandle: s.instagram_handle,
  facebook: s.facebook,
  facebookLive: s.facebook_live,
  youtube: s.youtube,
  freeShippingThreshold: Number(s.free_shipping_threshold),
  shippingFee: Number(s.shipping_fee),
  deliveryDays: s.delivery_days,
  lowStockThreshold: s.low_stock_threshold,
  // Top announcement bar (the dark strip above the logo)
  announceIntervalSeconds: (s.announce_interval_ms ?? 5000) / 1000,
  announceShowShipping: s.announce_show_shipping ?? true,
  announceShowSale: s.announce_show_sale ?? true,
  announceShowNewArrivals: s.announce_show_new_arrivals ?? true,
  announceShowPrebooking: s.announce_show_prebooking ?? true,
  announceNewArrivalsCount: s.announce_new_arrivals_count ?? 5,
  announceMessage: s.announce_message ?? "",
  updatedAt: s.updated_at,
});

export const GET = withAdmin(async () => {
  const result = await db.query("SELECT * FROM store_settings WHERE id");
  if (!result.rows[0]) throw new HttpError(500, "Store settings are missing. Run npm run db:migrate.");
  return NextResponse.json({ settings: toDto(result.rows[0]) });
});

const PHONE = /^\+?[0-9][0-9 ()-]{7,19}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function url(value, label) {
  const text = str(value, 300);
  if (!text) return "";
  if (!/^https:\/\/[^\s]+$/.test(text)) throw badRequest(`${label} must be a full https:// link.`);
  return text;
}

function wholeNumber(value, label, min, max) {
  const n = Number(value);
  if (!Number.isInteger(n) || n < min || n > max) throw badRequest(`${label} must be a whole number from ${min} to ${max}.`);
  return n;
}

/** Seconds per message in the top bar (0.5 steps, 1–10 s), stored as milliseconds. */
function announceIntervalMs(value) {
  const seconds = Number(value ?? 5);
  if (!Number.isFinite(seconds) || seconds < 1 || seconds > 10) {
    throw badRequest("Top bar time per message must be between 1 and 10 seconds.");
  }
  return Math.round(seconds * 2) * 500;
}

export const PUT = withAdmin(async (request) => {
  const b = await request.json().catch(() => ({}));
  const phone = str(b.phone, 25);
  const whatsapp = str(b.whatsapp, 25);
  const email = str(b.email, 254).toLowerCase();
  const address = str(b.address, 200);
  if (!PHONE.test(phone)) throw badRequest("Enter a valid phone number, e.g. +91 91634 74500.");
  if (!PHONE.test(whatsapp)) throw badRequest("Enter a valid WhatsApp number with country code.");
  if (!EMAIL.test(email)) throw badRequest("Enter a valid support email.");
  if (address.length < 3) throw badRequest("Enter the store address.");

  let handle = str(b.instagramHandle, 40);
  if (handle && !handle.startsWith("@")) handle = `@${handle}`;

  const values = [
    phone, whatsapp, email, address,
    url(b.instagram, "Instagram"), handle, url(b.facebook, "Facebook"),
    url(b.facebookLive, "Facebook Live"), url(b.youtube, "YouTube"),
    wholeNumber(b.freeShippingThreshold, "Free shipping threshold", 0, 10_000_000),
    wholeNumber(b.shippingFee, "Shipping fee", 0, 100_000),
    wholeNumber(b.deliveryDays, "Delivery estimate", 1, 90),
    wholeNumber(b.lowStockThreshold, "Low-stock level", 0, 1000),
    announceIntervalMs(b.announceIntervalSeconds),
    b.announceShowShipping !== false,
    b.announceShowSale !== false,
    b.announceShowNewArrivals !== false,
    wholeNumber(b.announceNewArrivalsCount ?? 5, "New arrivals in the top bar", 1, 12),
    str(b.announceMessage, 140),
    b.announceShowPrebooking !== false,
  ];

  const result = await db.query(
    `UPDATE store_settings SET
       phone = $1, whatsapp = $2, email = $3, address = $4, instagram = $5, instagram_handle = $6,
       facebook = $7, facebook_live = $8, youtube = $9, free_shipping_threshold = $10,
       shipping_fee = $11, delivery_days = $12, low_stock_threshold = $13,
       announce_interval_ms = $14, announce_show_shipping = $15, announce_show_sale = $16,
       announce_show_new_arrivals = $17, announce_new_arrivals_count = $18, announce_message = $19,
       announce_show_prebooking = $20,
       updated_at = NOW()
     WHERE id RETURNING *`,
    values,
  );
  return NextResponse.json({ settings: toDto(result.rows[0]) });
});
