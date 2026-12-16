import { connection } from "next/server";
import db from "@/lib/db";
import { CATEGORY_META, type CategoryMeta } from "@/data/categories";
import { NAV_ITEMS } from "@/data/site";
import type { CategorySlug, NavItem, NavPreview } from "@/types";

/**
 * Category settings edited in the admin app (name, tagline, banner, order,
 * visibility). The five routes themselves stay fixed; built-in values from
 * data/categories.ts are the fallback if the database can't be reached.
 */
export interface CategorySettings extends CategoryMeta {
  navLabel: string;
  sortOrder: number;
  isVisible: boolean;
}

const DEFAULTS: CategorySettings[] = Object.values(CATEGORY_META).map((meta, index) => ({
  ...meta,
  navLabel: NAV_ITEMS.find((item) => item.href === `/${meta.slug}`)?.label ?? meta.title,
  sortOrder: index,
  isVisible: true,
}));

export async function getCategories(): Promise<CategorySettings[]> {
  await connection();
  try {
    const result = await db.query<{
      slug: CategorySlug;
      nav_label: string;
      title: string;
      eyebrow: string;
      description: string;
      banner_url: string;
      sort_order: number;
      is_visible: boolean;
    }>(
      `SELECT slug, nav_label, title, eyebrow, description, banner_url, sort_order, is_visible
       FROM categories ORDER BY sort_order, slug`,
    );
    if (result.rows.length === 0) return DEFAULTS;
    return result.rows.map((row) => ({
      slug: row.slug,
      navLabel: row.nav_label,
      title: row.title,
      eyebrow: row.eyebrow,
      description: row.description,
      banner: row.banner_url,
      sortOrder: row.sort_order,
      isVisible: row.is_visible,
    }));
  } catch {
    console.error("Loading categories failed; using built-in defaults");
    return DEFAULTS;
  }
}

export async function getCategory(slug: CategorySlug): Promise<CategorySettings> {
  const categories = await getCategories();
  return categories.find((c) => c.slug === slug) ?? DEFAULTS.find((c) => c.slug === slug)!;
}

/**
 * Mega-menu picture cards built from real products, per category: exclusive
 * pieces first, then the newest, three each. The Premium Design Collection gets
 * one per atelier line (saree, suits, indo western, lahanga) instead.
 * Returns {} if the database can't be reached, so the menu keeps its built-in pictures.
 */
export async function getMenuPreviews(): Promise<Partial<Record<CategorySlug, NavPreview[]>>> {
  try {
    const result = await db.query<{
      category: CategorySlug;
      title: string;
      image_url: string;
      subcategory: string | null;
      premium_line: string | null;
    }>(
      `SELECT category, title, image_url, subcategory, premium_line FROM (
         SELECT p.category, p.title, p.image_url, p.subcategory, p.premium_line, p.is_exclusive, p.created_at, p.id,
                ROW_NUMBER() OVER (
                  PARTITION BY p.category,
                               CASE WHEN p.category = 'premium-design-collection' THEN p.premium_line END
                  ORDER BY p.is_exclusive DESC, p.created_at DESC, p.id
                ) AS rank
         FROM products p
         WHERE p.is_published AND p.image_url <> ''
       ) ranked
       WHERE (category = 'premium-design-collection' AND rank = 1)
          OR (category <> 'premium-design-collection' AND rank <= 3)
       ORDER BY category,
                CASE premium_line WHEN 'saree' THEN 1 WHEN 'suits' THEN 2 WHEN 'indo-western' THEN 3 WHEN 'lahanga' THEN 4 ELSE 5 END,
                is_exclusive DESC, created_at DESC, id`,
    );
    const previews: Partial<Record<CategorySlug, NavPreview[]>> = {};
    for (const row of result.rows) {
      // Each card opens the category page on the product's own section.
      const href = row.subcategory
        ? `/${row.category}?type=${row.subcategory}`
        : row.premium_line
          ? `/${row.category}?line=${row.premium_line}`
          : `/${row.category}`;
      (previews[row.category] ??= []).push({ label: row.title, image: row.image_url, href });
    }
    return previews;
  } catch {
    console.error("Loading menu pictures failed; using built-in pictures");
    return {};
  }
}

/** The static mega-menu items, renamed, reordered and filtered by the admin settings. */
export function buildNavItems(
  categories: CategorySettings[],
  previews: Partial<Record<CategorySlug, NavPreview[]>> = {},
): NavItem[] {
  return categories
    .filter((c) => c.isVisible)
    .map((c) => {
      const item = NAV_ITEMS.find((nav) => nav.href === `/${c.slug}`);
      if (!item) return null;
      // Product photos replace the built-in pictures once the category has any products.
      const fromProducts = previews[c.slug];
      return {
        ...item,
        label: c.navLabel,
        previews: fromProducts?.length ? fromProducts : item.previews,
      };
    })
    .filter((item): item is NavItem => item !== null);
}
