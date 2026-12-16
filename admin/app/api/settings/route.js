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
  facebookLiveVideo: s.facebook_live_video,
  youtube: s.youtube,
  freeShippingThreshold: Number(s.free_shipping_threshold),
  shippingFee: Number(s.shipping_fee),
  deliveryDays: s.delivery_days,
  lowStockThreshold: s.low_stock_threshold,
  updatedAt: s.updated_at,
});

export const GET = withAdmin(async () => {
  const result = await db.query("SELECT * FROM store_settings WHERE id");
  if (!result.rows[0]) throw new HttpError(500, "Store settings are missing. Run npm run db:migrate.");
  return NextResponse.json({ settings: toDto(result.rows[0]) });
});

const PHONE = /^\+?[0-9][0-9 ()-]{7,19}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const FACEBOOK_HOSTS = new Set(["facebook.com", "www.facebook.com", "m.facebook.com", "web.facebook.com"]);

function url(value, label) {
  const text = str(value, 300);
  if (!text) return "";
  if (!/^https:\/\/[^\s]+$/.test(text)) throw badRequest(`${label} must be a full https:// link.`);
  return text;
}

function facebookVideoUrl(value) {
  const text = url(value, "Facebook Live video link");
  if (!text) return "";
  let u;
  try { u = new URL(text); } catch { throw badRequest("Facebook Live video link must be a full https:// link."); }
  const path = u.pathname;
  const ok =
    (u.hostname === "fb.watch" && path.length > 1) ||
    (FACEBOOK_HOSTS.has(u.hostname) &&
      (/\/videos\/[^/]+/.test(path) || /^\/reel\/[^/]+/.test(path) || /^\/share\/[vr]\/[^/]+/.test(path) ||
        (path.startsWith("/watch") && u.searchParams.has("v"))));
  if (!ok) {
    throw badRequest(
      "Facebook Live video link must point to one video, e.g. https://www.facebook.com/yourpage/videos/1234567890 — a page link can't be played on the website.",
    );
  }
  return text;
}

/** A direct link to one video (not a share shortcut), trimmed of tracking parameters, or null. */
function directVideoUrl(text) {
  let u;
  try { u = new URL(text); } catch { return null; }
  if (u.protocol !== "https:" || !FACEBOOK_HOSTS.has(u.hostname)) return null;
  const path = u.pathname;
  if (/\/videos\/[^/]+/.test(path) || /^\/reel\/[^/]+/.test(path)) {
    return `https://www.facebook.com${path}`;
  }
  if (path.startsWith("/watch") && u.searchParams.get("v")) {
    return `https://www.facebook.com${path}?v=${encodeURIComponent(u.searchParams.get("v"))}`;
  }
  return null;
}

/**
 * Share shortcuts (Share → Copy link: /share/v/…, /share/r/…, fb.watch/…) open fine in a
 * browser, but Facebook's embedded player can't follow them and shows "Video unavailable".
 * Follow the redirect once, on save, and store the video's real address instead.
 * If Facebook doesn't answer, the pasted link is kept so saving never fails because of this.
 */
async function resolveFacebookShareLink(text) {
  if (!text) return text;
  const direct = directVideoUrl(text);
  if (direct) return direct;
  let next = text;
  for (let hop = 0; hop < 4; hop++) {
    let response;
    try {
      response = await fetch(next, {
        method: "GET",
        redirect: "manual",
        cache: "no-store",
        // Facebook answers its own link-preview crawler with a plain redirect; a browser
        // user agent gets a login wall instead.
        headers: { "User-Agent": "facebookexternalhit/1.1" },
        signal: AbortSignal.timeout(5000),
      });
    } catch {
      return text;
    }
    const location = response.headers.get("location");
    if (response.status < 300 || response.status >= 400 || !location) return text;
    next = new URL(location, next).toString();
    const resolved = directVideoUrl(next);
    if (resolved) return resolved;
  }
  return text;
}

function wholeNumber(value, label, min, max) {
  const n = Number(value);
  if (!Number.isInteger(n) || n < min || n > max) throw badRequest(`${label} must be a whole number from ${min} to ${max}.`);
  return n;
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

  const liveVideo = await resolveFacebookShareLink(facebookVideoUrl(b.facebookLiveVideo));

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
    liveVideo,
  ];

  const result = await db.query(
    `UPDATE store_settings SET
       phone = $1, whatsapp = $2, email = $3, address = $4, instagram = $5, instagram_handle = $6,
       facebook = $7, facebook_live = $8, youtube = $9, free_shipping_threshold = $10,
       shipping_fee = $11, delivery_days = $12, low_stock_threshold = $13, facebook_live_video = $14,
       updated_at = NOW()
     WHERE id RETURNING *`,
    values,
  );
  return NextResponse.json({ settings: toDto(result.rows[0]) });
});
