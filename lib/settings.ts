import { connection } from "next/server";
import db from "@/lib/db";
import { DEFAULT_SETTINGS, type StoreSettings } from "@/lib/settings-defaults";

export { DEFAULT_SETTINGS, type StoreSettings };

/** Loads the admin-edited store settings, falling back to the defaults. */
export async function getStoreSettings(): Promise<StoreSettings> {
  await connection();
  try {
    const result = await db.query(
      `SELECT phone, whatsapp, email, address, instagram, instagram_handle, facebook,
              facebook_live, facebook_live_video, youtube, free_shipping_threshold, shipping_fee, delivery_days
       FROM store_settings WHERE id LIMIT 1`,
    );
    const row = result.rows[0];
    if (!row) return DEFAULT_SETTINGS;
    return {
      ...DEFAULT_SETTINGS,
      phone: row.phone,
      whatsapp: row.whatsapp,
      email: row.email,
      address: row.address,
      instagram: row.instagram,
      handle: row.instagram_handle,
      facebook: row.facebook,
      facebookLive: row.facebook_live,
      facebookLiveVideo: row.facebook_live_video,
      youtube: row.youtube,
      freeShippingThreshold: Number(row.free_shipping_threshold),
      shippingFee: Number(row.shipping_fee),
      deliveryDays: row.delivery_days,
    };
  } catch {
    console.error("Loading store settings failed; using defaults");
    return DEFAULT_SETTINGS;
  }
}
