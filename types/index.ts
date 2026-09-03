/**
 * Shared domain types for the Unique Boutique storefront.
 * This phase is static — everything is fed from `data/mockProducts.ts`.
 */

export type CategorySlug =
  | "saree"
  | "suits"
  | "premium-design-collection"
  | "indo-western"
  | "lahanga";

/** The four filterable sub-types that only apply to `/suits`. */
export type SuitSubtype = "3-piece-set" | "2-piece-set" | "co-ord-set" | "kurtis";

/**
 * Premium Design Collection is a couture edition of the other four nav
 * sections — every atelier piece belongs to exactly one of these lines.
 */
export type PremiumLine = "saree" | "suits" | "indo-western" | "lahanga";

export type ProductBadge =
  | "New"
  | "Bestseller"
  | "Limited Edition"
  | "Exclusive"
  | "Handcrafted";

export interface PreBookingInfo {
  /** Booking amount payable up front, in INR. */
  depositAmount: number;
  /** Human readable delivery window, e.g. "4–6 weeks". */
  expectedDelivery: string;
  /** Remaining slots in the production run. */
  slotsLeft: number;
  /** Short note about the make-to-order process. */
  note: string;
}

export interface Product {
  id: string;
  slug: string;
  title: string;
  category: CategorySlug;
  subcategory?: SuitSubtype;
  /** Atelier line the piece sits in — only set on premium products. */
  premiumLine?: PremiumLine;
  /** Selling price in INR. */
  price: number;
  /** Pre-discount price in INR. Absent when the item is not discounted. */
  mrp?: number;
  image: string;
  hoverImage?: string;
  fabric: string;
  color: string;
  work: string;
  sizes: string[];
  badge?: ProductBadge;
  rating: number;
  reviewCount: number;
  isNewArrival?: boolean;
  isExclusive?: boolean;
  onSale?: boolean;
  /** ISO date used by the sale countdown banner. */
  saleEndsAt?: string;
  preBooking?: PreBookingInfo;
  /** ISO date — drives the "Newest first" sort. */
  createdAt: string;
}

export interface CartItem {
  product: Product;
  quantity: number;
  size: string;
}

export interface NavPreview {
  label: string;
  image: string;
  href: string;
}

export interface NavItem {
  label: string;
  href: string;
  /** Text links shown in the left column of the mega menu. */
  highlights: { label: string; href: string }[];
  /** Image cards shown on the right of the mega menu. */
  previews: NavPreview[];
  blurb: string;
  /** Small pill rendered beside the nav label, e.g. "New", "Sale". */
  badge?: string;
  /** Tone of that pill — `pink` shouts, `brown` whispers. */
  badgeTone?: "pink" | "brown";
  /** One-line hook shown in the mega menu header. */
  tagline?: string;
}

export interface LookbookSlide {
  id: string;
  eyebrow: string;
  title: string;
  description: string;
  image: string;
  ctaLabel: string;
  ctaHref: string;
}

export interface InstaPost {
  id: string;
  image: string;
  caption: string;
  likes: number;
  comments: number;
  href: string;
}

export interface IndianState {
  code: string;
  name: string;
  /** Existing interest registrations — seeds the vote bars. */
  votes: number;
  /** Optional already-scheduled show. */
  scheduled?: string;
}

export type SortOption =
  | "featured"
  | "price-asc"
  | "price-desc"
  | "newest";

export interface OrderTrackingStage {
  label: string;
  description: string;
  date: string;
  done: boolean;
}

export interface TrackedOrder {
  id: string;
  placedOn: string;
  courier: string;
  awb: string;
  estimatedDelivery: string;
  items: { title: string; qty: number; image: string }[];
  stages: OrderTrackingStage[];
}
