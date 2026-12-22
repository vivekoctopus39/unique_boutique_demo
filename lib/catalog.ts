import { connection } from "next/server";
import db from "@/lib/db";
import { FESTIVAL_SALE_SQL } from "@/lib/festival";
import { withFestivalDiscount } from "@/lib/pricing";
import type { CategorySlug, FestivalSale, PremiumLine, Product } from "@/types";

/**
 * Storefront catalogue, read from Postgres (managed in the admin app).
 * `connection()` opts each page into request-time rendering, so admin edits
 * show up on the next page load.
 */

type ProductRow = {
  id: string;
  slug: string;
  title: string;
  category: CategorySlug;
  subcategory: Product["subcategory"] | null;
  premium_line: PremiumLine | null;
  price: string;
  mrp: string | null;
  image_url: string;
  hover_image_url: string | null;
  hover_video_url: string | null;
  fabric: string;
  color: string;
  work: string;
  badge: Product["badge"] | null;
  rating: string;
  review_count: number;
  is_new_arrival: boolean;
  offers_tailor_fit: boolean | undefined;
  show_rating: boolean | undefined;
  is_exclusive: boolean;
  on_sale: boolean;
  sale_ends_at: Date | null;
  prebook_deposit: string | null;
  prebook_delivery: string | null;
  prebook_slots_left: number | null;
  prebook_note: string | null;
  created_at: Date;
  sizes: string[] | null;
  size_prices: Record<string, number> | null;
  festival: { festival_name: string; discount_percent: string; ends_at: string } | null;
};

const SELECT_PRODUCTS = `
  SELECT p.*,
         ARRAY(SELECT s.label FROM product_sizes s
               WHERE s.product_id = p.id ORDER BY s.position, s.label) AS sizes,
         (SELECT json_object_agg(s.label, s.price) FROM product_sizes s
           WHERE s.product_id = p.id AND s.price IS NOT NULL) AS size_prices,
         ${FESTIVAL_SALE_SQL} AS festival
  FROM products p`;

export function toProduct(row: ProductRow): Product {
  const product = toBaseProduct(row);
  const festival: FestivalSale | null = row.festival
    ? {
        name: row.festival.festival_name,
        discountPercent: Number(row.festival.discount_percent),
        endsAt: new Date(row.festival.ends_at).toISOString(),
      }
    : null;
  if (!festival?.discountPercent) return product;
  // Show the pre-festival price struck through unless a higher MRP is already set.
  return {
    ...withFestivalDiscount(product, festival.discountPercent),
    mrp: Math.max(product.mrp ?? 0, product.price),
    festival,
  };
}

function toBaseProduct(row: ProductRow): Product {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    category: row.category,
    subcategory: row.subcategory ?? undefined,
    premiumLine: row.premium_line ?? undefined,
    price: Number(row.price),
    mrp: row.mrp === null ? undefined : Number(row.mrp),
    image: row.image_url,
    hoverImage: row.hover_image_url ?? undefined,
    hoverVideo: row.hover_video_url ?? undefined,
    fabric: row.fabric,
    color: row.color,
    work: row.work,
    sizes: row.sizes?.length ? row.sizes : ["Free Size"],
    sizePrices: row.size_prices ?? undefined,
    badge: row.badge ?? undefined,
    rating: Number(row.rating),
    reviewCount: row.review_count,
    // Undefined only before the migration added the column; then the rating stays shown.
    showRating: row.show_rating !== false,
    isNewArrival: row.is_new_arrival,
    // Undefined only before the migration added the column; then nothing offers it.
    offersTailorFit: row.offers_tailor_fit === true,
    isExclusive: row.is_exclusive,
    onSale: row.on_sale,
    saleEndsAt: row.sale_ends_at?.toISOString(),
    preBooking:
      row.prebook_deposit !== null
        ? {
            depositAmount: Number(row.prebook_deposit),
            expectedDelivery: row.prebook_delivery ?? "",
            slotsLeft: row.prebook_slots_left ?? 0,
            note: row.prebook_note ?? "",
          }
        : undefined,
    createdAt: row.created_at.toISOString(),
  };
}

/** All published products, newest first within insertion order of the catalogue. */
export async function getProducts(): Promise<Product[]> {
  await connection();
  const result = await db.query<ProductRow>(
    `${SELECT_PRODUCTS} WHERE p.is_published AND NOT EXISTS (SELECT 1 FROM categories c WHERE c.slug = p.category AND NOT c.is_visible) ORDER BY p.created_at DESC, p.id`,
  );
  return result.rows.map(toProduct);
}

/** Published products with the given ids (any order). Used to put approved tailor-fit pieces in the bag. */
export async function getProductsByIds(ids: string[]): Promise<Product[]> {
  if (ids.length === 0) return [];
  const result = await db.query<ProductRow>(`${SELECT_PRODUCTS} WHERE p.is_published AND p.id = ANY($1::text[])`, [ids]);
  return result.rows.map(toProduct);
}

export async function getByCategory(category: CategorySlug): Promise<Product[]> {
  await connection();
  const result = await db.query<ProductRow>(
    `${SELECT_PRODUCTS} WHERE p.is_published AND NOT EXISTS (SELECT 1 FROM categories c WHERE c.slug = p.category AND NOT c.is_visible) AND p.category = $1 ORDER BY p.created_at DESC, p.id`,
    [category],
  );
  return result.rows.map(toProduct);
}

export async function getPremiumByLine(line?: PremiumLine): Promise<Product[]> {
  const premium = await getByCategory("premium-design-collection");
  return line ? premium.filter((p) => p.premiumLine === line) : premium;
}

/* Pure selectors over an already-loaded list, so a page can query once. */
export const selectNewArrivals = (products: Product[], limit = 8) =>
  products
    .filter((p) => p.isNewArrival)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, limit);

export const selectExclusive = (products: Product[], limit = 4) =>
  products.filter((p) => p.isExclusive).slice(0, limit);

/**
 * While a festival sale runs, the section shows exactly the products the admin picked
 * for it. With no sale running it falls back to the per-product "on sale" flag.
 */
export const selectOnSale = (products: Product[], limit = 8) => {
  const festival = products.filter((p) => p.festival);
  if (festival.length) return festival.slice(0, limit);
  return products.filter((p) => p.onSale && p.mrp).slice(0, limit);
};

/** The running festival sale, if any — the one ending soonest drives the banner. */
export const selectFestival = (products: Product[]): FestivalSale | undefined =>
  products
    .map((p) => p.festival)
    .filter((f): f is FestivalSale => Boolean(f))
    .sort((a, b) => a.endsAt.localeCompare(b.endsAt))[0];

export const selectPreBooking = (products: Product[], limit = 4) =>
  products.filter((p) => p.preBooking).slice(0, limit);

/** Latest running sale deadline — drives the countdown banner on the homepage. */
export const selectSaleDeadline = (products: Product[]): string => {
  // A live festival sale wins: its end time is when these prices actually go back up.
  const festival = selectFestival(products);
  if (festival) return festival.endsAt;
  const deadlines = products
    .map((p) => p.saleEndsAt)
    .filter((d): d is string => Boolean(d))
    .sort();
  return deadlines[deadlines.length - 1] ?? "2026-09-01T20:00:00+05:30";
};

/** Powers the navbar search dropdown. */
export async function searchProducts(query: string, limit = 6): Promise<Product[]> {
  const q = query.trim();
  if (q.length < 2) return [];
  const like = `%${q.replace(/[\\%_]/g, (m) => `\\${m}`)}%`;
  const result = await db.query<ProductRow>(
    `${SELECT_PRODUCTS}
     WHERE p.is_published AND NOT EXISTS (SELECT 1 FROM categories c WHERE c.slug = p.category AND NOT c.is_visible)
       AND (p.title ILIKE $1 OR p.fabric ILIKE $1 OR p.color ILIKE $1
            OR p.work ILIKE $1 OR p.category ILIKE $1)
     ORDER BY p.created_at DESC
     LIMIT $2`,
    [like, limit],
  );
  return result.rows.map(toProduct);
}
