/**
 * Shared by the cart UI and the order API so both compute the same totals.
 * The threshold and fee come from the admin Settings page (lib/settings.ts).
 */
export type ShippingRules = { freeShippingThreshold: number; shippingFee: number };

export type SizePriced = {
  /** Sell price (admin → Pricing). */
  price: number;
  /** Actual price before any standing discount, if the admin set one. */
  mrp?: number | null;
  sizePrices?: Record<string, number> | null;
};

export function unitPriceFor(product: SizePriced, size: string): number {
  return product.sizePrices?.[size] ?? product.price;
}

/** Keep in step with festivalPrice in admin/app/api/festival-sales/_sale.js. */
export function festivalPrice(price: number, discountPercent: number): number {
  return Math.round(price * (100 - discountPercent)) / 100;
}

/**
 * The actual (pre-discount) price behind a sell price. A size that costs more than the
 * base keeps its share of the markdown, so each size discounts off its own actual price.
 */
export function actualPriceFor(sell: number, basePrice: number, mrp?: number | null): number {
  if (!mrp || mrp <= basePrice || basePrice <= 0) return sell;
  return Math.round(sell * (mrp / basePrice) * 100) / 100;
}

/**
 * Applies a live festival discount to a product's base and per-size prices.
 * The festival price replaces the actual price: it is the actual price less the
 * discount, whatever the everyday sell price is — so on a piece already marked down
 * further than the festival percentage, the festival price is the higher of the two.
 */
export function withFestivalDiscount<T extends SizePriced>(product: T, discountPercent: number | null): T {
  if (!discountPercent) return product;
  const base = product.price;
  const discount = (sell: number) =>
    festivalPrice(actualPriceFor(sell, base, product.mrp), discountPercent);
  return {
    ...product,
    price: discount(base),
    sizePrices: product.sizePrices
      ? Object.fromEntries(Object.entries(product.sizePrices).map(([size, price]) => [size, discount(price)]))
      : product.sizePrices,
  };
}

export function shippingFeeFor(subtotal: number, rules: ShippingRules): number {
  return subtotal >= rules.freeShippingThreshold || subtotal === 0 ? 0 : rules.shippingFee;
}
