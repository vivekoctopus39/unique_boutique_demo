import { BRAND } from "@/data/site";

/**
 * Store-wide settings edited in the admin Settings page. The static values in
 * data/site.ts and lib/pricing.ts are the fallback if the database is down.
 */
export interface StoreSettings {
  name: string;
  tagline: string;
  phone: string;
  whatsapp: string;
  email: string;
  address: string;
  instagram: string;
  handle: string;
  facebook: string;
  facebookLive: string;
  /** A single public Facebook video / live link, played on the home page. "" = none. */
  facebookLiveVideo: string;
  youtube: string;
  freeShippingThreshold: number;
  shippingFee: number;
  deliveryDays: number;
}

export const DEFAULT_SETTINGS: StoreSettings = {
  name: BRAND.name,
  tagline: BRAND.tagline,
  phone: BRAND.phone,
  whatsapp: BRAND.whatsapp,
  email: BRAND.email,
  address: BRAND.address,
  instagram: BRAND.instagram,
  handle: BRAND.handle,
  facebook: BRAND.facebook,
  facebookLive: BRAND.facebookLive,
  facebookLiveVideo: "",
  youtube: BRAND.youtube,
  freeShippingThreshold: 4999,
  shippingFee: 149,
  deliveryDays: 7,
};
