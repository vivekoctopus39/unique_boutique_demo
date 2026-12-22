/** Tiny class-name joiner — keeps conditional Tailwind lists readable. */
export function cn(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}

/**
 * Whether a product's rating line ("★ 4.8 · 31 reviews") is shown: the admin hasn't hidden it
 * (product form → Rating & reviews) and there is a rating and at least one review to show.
 */
export const hasRating = (p: { rating: number; reviewCount: number; showRating?: boolean }) =>
  p.showRating !== false && p.rating > 0 && p.reviewCount > 0;

const inr = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

export function formatINR(value: number): string {
  return inr.format(value);
}

/** Percentage off, rounded down so we never overstate the discount. */
export function discountPercent(price: number, mrp?: number): number | null {
  if (!mrp || mrp <= price) return null;
  return Math.floor(((mrp - price) / mrp) * 100);
}

export function slugToTitle(slug: string): string {
  return slug
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

export function compactNumber(value: number): string {
  if (value < 1000) return String(value);
  return `${(value / 1000).toFixed(value % 1000 === 0 ? 0 : 1)}k`;
}
