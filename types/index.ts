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

/** The four filterable sub-types of `/suits` (required on every suit). */
export type SuitSubtype = "3-piece-set" | "2-piece-set" | "co-ord-set" | "kurtis";

/** Optional sections of `/saree`, `/indo-western` and `/lahanga`. */
export type SareeSubtype =
  | "kanjivaram-silk"
  | "banarasi-katan"
  | "chanderi-cotton"
  | "organza-tissue"
  | "bridal-sarees";
export type IndoWesternSubtype =
  | "cape-drape-sets"
  | "dhoti-jumpsuits"
  | "pre-draped-sarees"
  | "sharara-sets";
export type LahangaSubtype =
  | "bridal-lehengas"
  | "sangeet-mehendi"
  | "reception-edit"
  | "heirloom-lehengas";

export type Subcategory = SuitSubtype | SareeSubtype | IndoWesternSubtype | LahangaSubtype;

export interface SubcategoryOption {
  value: Subcategory;
  label: string;
}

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

/** A running festival sale, as shown on product cards and the sale banner. */
export interface FestivalSale {
  name: string;
  discountPercent: number;
  /** ISO date the sale ends. */
  endsAt: string;
}

export interface Product {
  id: string;
  slug: string;
  title: string;
  category: CategorySlug;
  subcategory?: Subcategory;
  /** Atelier line the piece sits in — only set on premium products. */
  premiumLine?: PremiumLine;
  /** Selling price in INR. */
  price: number;
  /** Pre-discount price in INR. Absent when the item is not discounted. */
  mrp?: number;
  image: string;
  hoverImage?: string;
  hoverVideo?: string;
  fabric: string;
  color: string;
  work: string;
  sizes: string[];
  /** Price per size in INR. A size without an entry uses `price`. */
  sizePrices?: Record<string, number>;
  badge?: ProductBadge;
  rating: number;
  reviewCount: number;
  isNewArrival?: boolean;
  isExclusive?: boolean;
  onSale?: boolean;
  /** ISO date used by the sale countdown banner. */
  saleEndsAt?: string;
  /** Set while a festival sale (admin → Festival Sales) is live for this product. */
  festival?: FestivalSale;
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
  /** Closing line set in the display serif, e.g. a campaign sign-off. */
  signature?: string;
  image: string;
  ctaLabel: string;
  ctaHref: string;
  /** Brand book surface for the text panel. */
  tone: "cream" | "blush" | "brown" | "rose";
}

export interface InstaPost {
  id: string;
  image: string;
  caption: string;
  likes: number;
  comments: number;
  href: string;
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

export type OrderStatus =
  | "pending_payment"
  | "confirmed"
  | "packed"
  | "shipped"
  | "out_for_delivery"
  | "delivered"
  | "cancelled";

export interface TrackedOrder {
  id: string;
  status?: OrderStatus;
  placedOn: string;
  courier: string;
  awb: string;
  estimatedDelivery: string;
  /** Grand total in INR, including shipping. */
  total?: number;
  items: { title: string; qty: number; image: string; size?: string }[];
  stages: OrderTrackingStage[];
}

export type Gender = "women" | "men" | "other";

export type PreferredSize = "XS" | "S" | "M" | "L" | "XL" | "XXL" | "Free Size";

export interface Customer {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  gender: Gender | null;
  preferredSize: PreferredSize | null;
}

export interface OrderSummary {
  id: string;
  status: OrderStatus;
  placedOn: string;
  total: number;
  itemCount: number;
}
